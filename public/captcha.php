<?php
require 'auth.php';
// 1. Генерируем 5-символьный код (без похожих символов: 0/O, 1/l/I)
$chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
$code = '';
for ($i = 0; $i < 5; $i++) {
    $code .= $chars[random_int(0, strlen($chars) - 1)];
}

$_SESSION['captcha_code'] = strtolower($code);
$_SESSION['captcha_time'] = time();

$width  = 180;
$height = 65;

// Создаём временный холст для отрисовки исходного текста
$src = imagecreatetruecolor($width, $height);
$bg = imagecolorallocate($src, 240, 240, 240);
imagefilledrectangle($src, 0, 0, $width, $height, $bg);

// 2. Рисуем символы ближе друг к другу (с лёгким нахлёстом) и разным размером
$font = __DIR__ . '/arial.ttf';
if (!file_exists($font)) {
    $color = imagecolorallocate($src, 30, 30, 30);
    imagestring($src, 5, 55, 24, $code, $color);
} else {
    for ($i = 0; $i < 5; $i++) {
        $c = imagecolorallocate($src, random_int(20, 75), random_int(20, 75), random_int(20, 75));
        $angle = random_int(-28, 28);
        $size  = random_int(21, 25);
        $x     = 18 + $i * 27 + random_int(-3, 3); // символы почти касаются друг друга
        $y     = 45 + random_int(-6, 6);
        imagettftext($src, $size, $angle, $x, $y, $c, $font, $code[$i]);
    }
}

// 3. Накладываем волновое искажение (синусоиду) на итоговый холст
$img = imagecreatetruecolor($width, $height);
imagefilledrectangle($img, 0, 0, $width, $height, $bg);

$amplitudeX = random_int(2, 4);   // сила горизонтальной волны
$periodX    = random_int(18, 28); // частота горизонтальной волны
$amplitudeY = random_int(2, 4);   // сила вертикальной волны
$periodY    = random_int(25, 40); // частота вертикальной волны
$phase      = random_int(0, 100);

for ($x = 0; $x < $width; $x++) {
    for ($y = 0; $y < $height; $y++) {
        $srcX = (int)($x + $amplitudeX * sin($y / $periodX + $phase));
        $srcY = (int)($y + $amplitudeY * sin($x / $periodY + $phase));

        if ($srcX >= 0 && $srcX < $width && $srcY >= 0 && $srcY < $height) {
            $rgb = imagecolorat($src, $srcX, $srcY);
            imagesetpixel($img, $x, $y, $rgb);
        }
    }
}

// 4. Добавляем кривые дуги поверх букв тем же тёмным цветом, что и текст
for ($i = 0; $i < 4; $i++) {
    $arcColor = imagecolorallocate($img, random_int(30, 90), random_int(30, 90), random_int(30, 90));
    imagesetthickness($img, random_int(1, 2));
    imagearc(
        $img,
        random_int(20, $width - 20),
        random_int(10, $height - 10),
        random_int(60, 140),
        random_int(30, 80),
        random_int(0, 180),
        random_int(180, 360),
        $arcColor
    );
}

// 5. Лёгкий фоновый шум (точки)
for ($i = 0; $i < 150; $i++) {
    $c = imagecolorallocate($img, random_int(140, 210), random_int(140, 210), random_int(140, 210));
    imagesetpixel($img, random_int(0, $width - 1), random_int(0, $height - 1), $c);
}

header('Content-Type: image/png');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
imagepng($img);
