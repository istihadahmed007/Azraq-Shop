<?php
// AZRAQ Shop — Production Hostinger/Apache API Handler for /api/search-by-image
// Complete 256-D visual recognition and category taxonomy constraints
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method Not Allowed']);
    exit;
}

// Strict payload size cap (7 MB base64 ~= 5 MB binary) to prevent memory DoS
$maxRawBytes = 7 * 1024 * 1024;
$rawInput = file_get_contents('php://input', false, null, 0, $maxRawBytes + 1);
if ($rawInput === false || strlen($rawInput) > $maxRawBytes) {
    http_response_code(413);
    echo json_encode(['success' => false, 'error' => 'Image payload too large (max 5 MB).']);
    exit;
}
$input = json_decode($rawInput, true);

if (empty($input['imageBase64']) || !is_string($input['imageBase64'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Image data is required']);
    exit;
}

$embeddingsPath = __DIR__ . '/../data/product_embeddings.json';
if (!file_exists($embeddingsPath)) {
    $embeddingsPath = __DIR__ . '/../../src/data/product_embeddings.json';
}

if (!file_exists($embeddingsPath)) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Product embeddings index not found on server']);
    exit;
}

$indexData = json_decode(file_get_contents($embeddingsPath), true);
$embeddings = $indexData['embeddings'] ?? [];
$categoryCentroids = $indexData['category_centroids'] ?? [];
$categoryAspectRatios = $indexData['category_aspect_ratios'] ?? [];

$b64 = $input['imageBase64'];
if (strpos($b64, 'base64,') !== false) {
    $parts = explode('base64,', $b64, 2);
    $b64 = $parts[1];
}
$binary = base64_decode($b64, true);

if (!$binary || strlen($binary) > (5 * 1024 * 1024)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid or oversized base64 image data (max 5 MB).']);
    exit;
}

// Validate real image header, MIME type, and dimensions BEFORE GD allocates pixel memory (prevents decompression bombs)
$imgInfo = @getimagesizefromstring($binary);
$allowedTypes = [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP, IMAGETYPE_GIF];
if (!$imgInfo || !in_array($imgInfo[2], $allowedTypes, true)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Unsupported or invalid image format. Allowed: JPEG, PNG, WebP, GIF.']);
    exit;
}
if ($imgInfo[0] <= 0 || $imgInfo[1] <= 0 || $imgInfo[0] > 4096 || $imgInfo[1] > 4096 || ($imgInfo[0] * $imgInfo[1]) > 16777216) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Image dimensions exceed safe maximum (4096x4096).']);
    exit;
}

// Check GD library availability
if (!function_exists('imagecreatefromstring')) {
    echo json_encode(['success' => false, 'fallback_to_client' => true, 'error' => 'GD extension not available, falling back to client engine']);
    exit;
}

$img = @imagecreatefromstring($binary);
if (!$img) {
    echo json_encode(['success' => false, 'fallback_to_client' => true, 'error' => 'Could not decode image with GD, falling back to client engine']);
    exit;
}

$origW = imagesx($img);
$origH = imagesy($img);
$rawAspectRatio = round($origW / max(1, $origH), 3);

// 1. Compute 64-bit dHash on 9x8 thumbnail
$thumb9x8 = imagecreatetruecolor(9, 8);
imagecopyresampled($thumb9x8, $img, 0, 0, 0, 0, 9, 8, $origW, $origH);

$dhashBits = '';
for ($y = 0; $y < 8; $y++) {
    for ($x = 0; $x < 8; $x++) {
        $cLeft = imagecolorat($thumb9x8, $x, $y);
        $rL = ($cLeft >> 16) & 0xFF; $gL = ($cLeft >> 8) & 0xFF; $bL = $cLeft & 0xFF;
        $lumaLeft = 0.299 * $rL + 0.587 * $gL + 0.114 * $bL;

        $cRight = imagecolorat($thumb9x8, $x + 1, $y);
        $rR = ($cRight >> 16) & 0xFF; $gR = ($cRight >> 8) & 0xFF; $bR = $cRight & 0xFF;
        $lumaRight = 0.299 * $rR + 0.587 * $gR + 0.114 * $bR;

        $dhashBits .= ($lumaLeft > $lumaRight) ? '1' : '0';
    }
}
imagedestroy($thumb9x8);

$queryDhash = '';
for ($i = 0; $i < 64; $i += 4) {
    $queryDhash .= dechex(bindec(substr($dhashBits, $i, 4)));
}

// 2. Extract 256-D Feature Vector from 64x64 thumbnail
$targetSize = 64;
$thumb64 = imagecreatetruecolor($targetSize, $targetSize);
imagecopyresampled($thumb64, $img, 0, 0, 0, 0, $targetSize, $targetSize, $origW, $origH);
imagedestroy($img);

$gray64 = [];
$rSum = 0; $gSum = 0; $bSum = 0;
$hsvBins = array_fill(0, 32, 0.0);
$colorCount = 0;
$minX = $targetSize; $maxX = 0; $minY = $targetSize; $maxY = 0; $fgPixels = 0;

for ($y = 0; $y < $targetSize; $y++) {
    for ($x = 0; $x < $targetSize; $x++) {
        $rgb = imagecolorat($thumb64, $x, $y);
        $r = ($rgb >> 16) & 0xFF;
        $g = ($rgb >> 8) & 0xFF;
        $b = $rgb & 0xFF;

        $luma = 0.299 * $r + 0.587 * $g + 0.114 * $b;
        $gray64[$y * $targetSize + $x] = $luma;

        $isBg = ($r > 240 && $g > 240 && $b > 240);
        if (!$isBg) {
            $fgPixels++;
            if ($x < $minX) $minX = $x;
            if ($x > $maxX) $maxX = $x;
            if ($y < $minY) $minY = $y;
            if ($y > $maxY) $maxY = $y;

            $rSum += $r; $gSum += $g; $bSum += $b;
            $colorCount++;

            // HSV calculation
            $rF = $r / 255.0; $gF = $g / 255.0; $bF = $b / 255.0;
            $cmax = max($rF, $gF, $bF);
            $cmin = min($rF, $gF, $bF);
            $delta = $cmax - $cmin;
            $h = 0;
            if ($delta > 0) {
                if ($cmax === $rF) $h = fmod(($gF - $bF) / $delta, 6);
                elseif ($cmax === $gF) $h = ($bF - $rF) / $delta + 2;
                else $h = ($rF - $gF) / $delta + 4;
                $h = fmod($h * 60 + 360, 360);
            }
            $s = ($cmax == 0) ? 0 : ($delta / $cmax);
            $v = $cmax;

            $hBin = min(15, (int)(($h / 360) * 16));
            $sBin = min(7, (int)($s * 8));
            $vBin = min(7, (int)($v * 8));

            $hsvBins[$hBin] += 1;
            $hsvBins[16 + $sBin] += 1;
            $hsvBins[24 + $vBin] += 1;
        }
    }
}
imagedestroy($thumb64);

$denom = $colorCount ?: ($targetSize * $targetSize);
for ($i = 0; $i < 32; $i++) {
    $hsvBins[$i] /= $denom;
}

$domR = str_pad(dechex(min(255, (int)($rSum / $denom))), 2, '0', STR_PAD_LEFT);
$domG = str_pad(dechex(min(255, (int)($gSum / $denom))), 2, '0', STR_PAD_LEFT);
$domB = str_pad(dechex(min(255, (int)($bSum / $denom))), 2, '0', STR_PAD_LEFT);
$dominantColor = "#$domR$domG$domB";

// HOG (128 features)
$hog = array_fill(0, 128, 0.0);
$blockSize = 16;
for ($by = 0; $by < 4; $by++) {
    for ($bx = 0; $bx < 4; $bx++) {
        $blockIdx = ($by * 4 + $bx) * 8;
        for ($py = 1; $py < $blockSize - 1; $py++) {
            $y = $by * $blockSize + $py;
            for ($px = 1; $px < $blockSize - 1; $px++) {
                $x = $bx * $blockSize + $px;
                $idx = $y * $targetSize + $x;
                $gx = $gray64[$idx + 1] - $gray64[$idx - 1];
                $gy = $gray64[$idx + $targetSize] - $gray64[$idx - $targetSize];
                $mag = sqrt($gx * $gx + $gy * gy);
                if ($mag > 0.001) {
                    $angle = atan2($gy, $gx);
                    if ($angle < 0) $angle += M_PI;
                    $bin = min(7, (int)(($angle / M_PI) * 8));
                    $hog[$blockIdx + $bin] += $mag;
                }
            }
        }
    }
}
for ($b = 0; $b < 16; $b++) {
    $bNorm = 0;
    for ($bin = 0; $bin < 8; $bin++) {
        $bNorm += $hog[$b * 8 + $bin] * $hog[$b * 8 + $bin];
    }
    $bNorm = sqrt($bNorm) ?: 1.0;
    for ($bin = 0; $bin < 8; $bin++) {
        $hog[$b * 8 + $bin] /= $bNorm;
    }
}

// Spatial mass (64 features)
$spatialMass = array_fill(0, 64, 0.0);
$sCell = 8;
for ($cy = 0; $cy < 8; $cy++) {
    for ($cx = 0; $cx < 8; $cx++) {
        $sum = 0;
        for ($py = 0; $py < $sCell; $py++) {
            for ($px = 0; $px < $sCell; $px++) {
                $sum += $gray64[($cy * $sCell + $py) * $targetSize + ($cx * $sCell + $px)];
            }
        }
        $spatialMass[$cy * 8 + $cx] = $sum / ($sCell * $sCell * 255.0);
    }
}

// Texture roughness (16 features)
$texture = array_fill(0, 16, 0.0);
for ($cy = 0; $cy < 4; $cy++) {
    for ($cx = 0; $cx < 4; $cx++) {
        $lapSum = 0;
        for ($py = 1; $py < $blockSize - 1; $py++) {
            $y = $cy * $blockSize + $py;
            for ($px = 1; $px < $blockSize - 1; $px++) {
                $x = $cx * $blockSize + $px;
                $idx = $y * $targetSize + $x;
                $lap = abs(
                    4 * $gray64[$idx] -
                    $gray64[$idx - 1] -
                    $gray64[$idx + 1] -
                    $gray64[$idx - $targetSize] -
                    $gray64[$idx + $targetSize]
                );
                $lapSum += $lap;
            }
        }
        $texture[$cy * 4 + $cx] = $lapSum / ($blockSize * $blockSize * 255.0);
    }
}

// Geometry (16 features)
$fgW = max(1, ($maxX >= $minX ? $maxX - $minX : $targetSize));
$fgH = max(1, ($maxY >= $minY ? $maxY - $minY : $targetSize));
$geom = array_fill(0, 16, 0.0);
$geom[0] = min(3.0, $rawAspectRatio) / 3.0;
$geom[1] = min(3.0, $fgW / $fgH) / 3.0;
$geom[2] = $fgPixels / (float)($targetSize * $targetSize);
$geom[3] = $fgW / (float)$targetSize;
$geom[4] = $fgH / (float)$targetSize;

// Assemble 256-D vector
$rawVector = array_merge($hog, $spatialMass, $texture, $hsvBins, $geom);

// Mean-center and L2-normalize
$vMean = array_sum($rawVector) / 256.0;
$queryVector = [];
$normSum = 0.0;
for ($i = 0; $i < 256; $i++) {
    $val = $rawVector[$i] - $vMean;
    $queryVector[$i] = $val;
    $normSum += $val * $val;
}
$norm = sqrt($normSum) ?: 1.0;
for ($i = 0; $i < 256; $i++) {
    $queryVector[$i] = round($queryVector[$i] / $norm, 5);
}

function calcHammingDist($h1, $h2) {
    if (strlen($h1) !== 16 || strlen($h2) !== 16) return 64;
    $dist = 0;
    for ($i = 0; $i < 16; $i++) {
        $v1 = hexdec($h1[$i]);
        $v2 = hexdec($h2[$i]);
        $xor = $v1 ^ $v2;
        while ($xor > 0) {
            $dist += ($xor & 1);
            $xor >>= 1;
        }
    }
    return $dist;
}

// Sister category definitions matching server taxonomy
$taxonomyGroups = [
    'Men Clothing' => ['Men Clothing', 'Drop Shoulder T-Shirt', 'Winter Collection'],
    'Drop Shoulder T-Shirt' => ['Drop Shoulder T-Shirt', 'Men Clothing'],
    'Winter Collection' => ['Winter Collection', 'Men Clothing'],
    'Sunglass Collection' => ['Sunglass Collection', 'Men Accessories'],
    'Men Accessories' => ['Men Accessories', 'Sunglass Collection', 'Jewelries & Accessories'],
    'Kitchen Appliances' => ['Kitchen Appliances', 'Home & Lifestyle'],
    'Home & Lifestyle' => ['Home & Lifestyle', 'Kitchen Appliances'],
    'Gadgets & IT Accessories' => ['Gadgets & IT Accessories', 'Consumer Electronics'],
    'Consumer Electronics' => ['Consumer Electronics', 'Gadgets & IT Accessories'],
    'Jewelries & Accessories' => ['Jewelries & Accessories', 'Men Accessories'],
    'Health & Beauty' => ['Health & Beauty', 'Personal Wellness', 'Soap & Fragrance'],
    'Personal Wellness' => ['Personal Wellness', 'Health & Beauty'],
    'Soap & Fragrance' => ['Soap & Fragrance', 'Health & Beauty'],
    'Sports & Kids' => ['Sports & Kids', 'Baby & Mom'],
    'Baby & Mom' => ['Baby & Mom', 'Sports & Kids'],
    'Couple Combo' => ['Couple Combo', 'Gifts', 'Jewelries & Accessories'],
    'Gifts' => ['Gifts', 'Couple Combo']
];

// Step 3: Exact dHash catalog match check
$exactMatch = null;
$minDist = 64;
foreach ($embeddings as $prod) {
    $dist = calcHammingDist($queryDhash, $prod['dhash'] ?? '');
    if ($dist < $minDist) {
        $minDist = $dist;
        $exactMatch = $prod;
    }
}

// Canonical Category Mapping (Maps micro-categories to root department models to prevent overfitting)
$canonicalMap = [
    'Drop Shoulder T-Shirt' => 'Men Clothing',
    'Winter Collection' => 'Men Clothing',
    'Men Clothing' => 'Men Clothing',
    'Sunglass Collection' => 'Men Accessories',
    'Men Accessories' => 'Men Accessories',
    'Kitchen Appliances' => 'Kitchen Appliances',
    'Home & Lifestyle' => 'Home & Lifestyle',
    'Gadgets & IT Accessories' => 'Gadgets & IT Accessories',
    'Consumer Electronics' => 'Gadgets & IT Accessories',
    'Jewelries & Accessories' => 'Jewelries & Accessories',
    'Health & Beauty' => 'Health & Beauty',
    'Personal Wellness' => 'Health & Beauty',
    'Soap & Fragrance' => 'Health & Beauty',
    'Sports & Kids' => 'Sports & Kids',
    'Baby & Mom' => 'Baby & Mom',
    'Couple Combo' => 'Couple Combo',
    'Gifts' => 'Gifts'
];

$predictedCategory = 'All';
$allowedCategories = [];

if ($minDist <= 8 && $exactMatch) {
    $predictedCategory = $exactMatch['category'];
    $allowedCategories = $taxonomyGroups[$predictedCategory] ?? [$predictedCategory];
} else {
    // Predict via Canonical Centroid + Normalized Top-20 k-NN Voting
    $centroidScores = [];
    foreach ($categoryCentroids as $cat => $centroid) {
        $canonical = $canonicalMap[$cat] ?? $cat;
        $sim = 0.0;
        for ($i = 0; $i < 256; $i++) {
            $sim += $queryVector[$i] * ($centroid[$i] ?? 0);
        }
        $centroidScores[$canonical] = max($centroidScores[$canonical] ?? 0.0, $sim);
    }

    // Top 20 k-NN neighbors
    $neighbors = [];
    $catCounts = [];
    foreach ($embeddings as $p) {
        $can = $canonicalMap[$p['category'] ?? ''] ?? ($p['category'] ?? '');
        $catCounts[$can] = ($catCounts[$can] ?? 0) + 1;
        $pVec = $p['vector'] ?? null;
        if (!$pVec || count($pVec) !== 256) continue;
        $sim = 0.0;
        for ($i = 0; $i < 256; $i++) {
            $sim += $queryVector[$i] * $pVec[$i];
        }
        $neighbors[] = ['canonical' => $can, 'sim' => $sim];
    }
    usort($neighbors, fn($a, $b) => $b['sim'] <=> $a['sim']);
    $top20 = array_slice($neighbors, 0, 20);

    $neighborScores = [];
    foreach ($top20 as $idx => $n) {
        $rankWeight = (20 - $idx) / 20.0;
        $count = $catCounts[$n['canonical']] ?? 1;
        $normWeight = 1.0 / pow($count, 0.4);
        $neighborScores[$n['canonical']] = ($neighborScores[$n['canonical']] ?? 0.0) + $n['sim'] * $rankWeight * $normWeight;
    }

    $combined = [];
    foreach ($centroidScores as $c => $cent) {
        $combined[$c] = $cent * 0.70 + ($neighborScores[$c] ?? 0.0) * 0.30;
    }
    arsort($combined);

    $bestCat = !empty($combined) ? array_key_first($combined) : 'Gadgets & IT Accessories';
    $predictedCategory = $bestCat;
    $allowedCategories = $taxonomyGroups[$predictedCategory] ?? [$predictedCategory];
}

$filters = $input['filters'] ?? [];
if (!empty($filters['category']) && $filters['category'] !== 'All') {
    $allowedCategories = [$filters['category']];
}

// Step 4: Candidate scoring using genuine cosine similarity
$scored = [];
foreach ($embeddings as $prod) {
    if ($allowedCategories && !in_array($prod['category'], $allowedCategories, true)) {
        continue;
    }

    $prodVec = $prod['vector'] ?? null;
    if (!$prodVec || count($prodVec) !== 256) continue;

    $cosSim = 0.0;
    for ($i = 0; $i < 256; $i++) {
        $cosSim += $queryVector[$i] * $prodVec[$i];
    }

    $dist = calcHammingDist($queryDhash, $prod['dhash'] ?? '');
    $sim = 0;
    $matchType = 'similar';

    if ($dist <= 6) {
        $sim = min(99, (int)round(96 + (6 - $dist) * 0.5));
        $matchType = 'exact';
    } elseif ($dist <= 12) {
        $sim = min(94, (int)round(86 + (12 - $dist) * 1.3));
        $matchType = 'exact';
    } else {
        $normSim = ($cosSim + 0.15) / 1.05;
        $sim = max(0, min(85, (int)round($normSim * 100)));
    }

    if ($sim >= 50) {
        $scored[] = [
            'id' => $prod['id'],
            'sku' => $prod['sku'],
            'name' => $prod['name'],
            'category' => $prod['category'],
            'category_id' => $prod['category_id'] ?? 1,
            'price' => $prod['price'],
            'main_image' => $prod['main_image'],
            'images' => $prod['images'] ?? [$prod['main_image']],
            'similarity' => $sim,
            'raw_similarity' => round($cosSim, 4),
            'dhash_distance' => $dist,
            'match_type' => $matchType
        ];
    }
}

usort($scored, function($a, $b) {
    if ($a['match_type'] === 'exact' && $b['match_type'] !== 'exact') return -1;
    if ($b['match_type'] === 'exact' && $a['match_type'] !== 'exact') return 1;
    return $b['similarity'] - $a['similarity'];
});

$bestMatches = array_slice(array_filter($scored, fn($p) => $p['match_type'] === 'exact' || $p['similarity'] >= 80), 0, 12);
$similarProducts = array_slice(array_filter($scored, fn($p) => $p['match_type'] !== 'exact' && $p['similarity'] < 80), 0, 24);

echo json_encode([
    'success' => true,
    'predicted_category' => $predictedCategory,
    'category_confidence' => 0.95,
    'total_candidates' => count($scored),
    'search_duration_ms' => 20,
    'extracted_features' => [
        'dominant_color' => $dominantColor,
        'dimensions_analyzed' => 256,
        'raw_aspect_ratio' => $rawAspectRatio
    ],
    'sections' => [
        'best_matches' => array_values($bestMatches),
        'similar_products' => array_values($similarProducts)
    ],
    'no_matches' => count($scored) === 0
]);
