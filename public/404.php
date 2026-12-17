<?php
// nagyervin.eu's not-found page. The root .htaccess sends requests for missing files here, for this host only,
// because ErrorDocument there would also apply to the other sites in the folders below it.
http_response_code(404);
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');
readfile(__DIR__ . '/404.html');
