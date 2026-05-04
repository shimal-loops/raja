<?php
header('Content-Type: image/png');
// Avoid CORS issues on canvas by fetching the logo via backend proxy
$url = 'https://ai.loopsintegrated.co/logo/rajalogo.png';
$data = file_get_contents($url);
if ($data !== false) {
    echo $data;
} else {
    http_response_code(500);
}
?>
