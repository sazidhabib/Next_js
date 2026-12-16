@echo off
set "NODE=C:\Program Files\nodejs\node.exe"
set "GEN=C:\Users\80509\.gemini\config\sidecars\daily-global-news-briefing\generator"
set "OUT=D:\Github\new_auto\2026-12-16"
set "RAW=%OUT%\_raw"

echo 1/3 Fetching editorial photos and speaker portrait...
"%NODE%" "%GEN%\fetch_photo.mjs" --url "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHYUkkRKVjx6v3wjvXNM1nhzhwnqUgztdLyotY3EyKzcPMsql2F0TSgKEomZX9FLvjEk2nCswhoscjwy7IiY4MPAu7_emZA-bmjNmpzOv_tx40r2ODuYcRYTiVN3ZqGrH-yecR7uDZyUBOjm82S-PTrdv5Tzhphg5Uxb3TsvN1_ILe0eBPAmqqQUA3WK4WKIAFidEZfz8doUWnVkwXLxTgcIA==" --out "%RAW%\card01.jpg"
"%NODE%" "%GEN%\fetch_photo.mjs" --url "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE1UJgnE6Cb5yZN9aAvlU8L9-VbxfMil3LPTm7mhhwrHhVBjlJ-nLjDqtGeuhbBZDRqJFa-xgsMT8IOUgjrcNS_0Adz4Y-ei1vHrt67GDhP8BkdV59L8w82KppKYuJQYoHk-y9RpNu-XAUaJYRNuJhLZX87Jkd40vje0vQmwnh8c9Vei9STv3a5GJdxhgt4cg69AyyVCID96HCES9vxj7XJyCGWQqZnPjaCLoWKN-110W-aABe8_nztURAgKSX6iHIyoM2YgWtW2hLxPaVxLjlsxYXXal6pd9Kuw-tzI0TTcmv7KSZI5ZQ-sz4ygwR1LXHyKX0z5HZAGlYsWmELuwysBA9cSyDQhyYzRKDSwok8jbrn-YnGMD19nlLXeky6F9Mekl15bRr5IdGFjky1887lV2YKhHeDc14tByefzmX5u0-EA2pVxKcmV2e9_hCOfbbw_doBAH-U" --out "%RAW%\card02.jpg"
"%NODE%" "%GEN%\fetch_photo.mjs" --url "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHQHtIS6KWbnHAjkCbh1L0Uw5fKpXbr6qPs_jTYvB24-RfYf4fNrVQXqRR_TBuklhGyDHzF0EKrndeg5oqjtTKPtmhZYsni3VAWYpKYK8c0ENpycWI7gCPpNRKE5YT6rsMy" --out "%RAW%\card03.jpg"
if not exist "%RAW%\card03.jpg" "%NODE%" "%GEN%\fetch_photo.mjs" --url "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHU6mwbFMuSaLSTLfoLfjdGNmm5Z5cTwmIxQjDrdxvD8Dv_ja8BC7gm1fSZ0VQvnILfl-Ms0OvuiGxntiDPTgtUGYW2YFtMQ5x65DV_pmL4ZBFW_fWtKfSPDOax-cyPE15kcVLn_TXzABCsmJRlrTLAnhPpx_cqVmT3sCteZcgGLNi7TW_B_Vwdj_7KqdOSDc94mYA1qJBPfkm0cCGe4la9MD9dtzZvrknwJq8=" --out "%RAW%\card03.jpg"
"%NODE%" "%GEN%\fetch_photo.mjs" --url "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQESrbpl9D6drPS5Iv_wC7kj_lwjTE9P7Mp6f-z8B-S344h9F1BIAZ5RYvGHvJUfC7wZ4x6WuRPjL2VBjXEnXEajqEB20AvMch0JWRmVCCu5UFsBM9uJ45gk5Tc6pGGexLVtNAB8CA3LCdaPiZO3A-52CJsQBze_9HpGEcfImBoX211DgnM73MAcnDg_tbRvNJhECiaapsurtDPLq9z4W9eiTvR_LIJ1CqQ5eFeEDbu6CI1nyqveXMO7RyY2" --out "%RAW%\card04.jpg"
"%NODE%" "%GEN%\fetch_photo.mjs" --url "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGAZGzpLEubLinL7ANyEPakMwVwAw45440Epjbt9z0Ij7pMOuQJF9N6356P8uEQVE_ggIMnKeqfRnOPI0fxJ4dVATLBJzvlia1BkJy-K6ZYjQJ5LpuKMRcRI8IgGbQhPi5FOjNKl6wGtr8d6jzvnuw7pZ-jsyKWONACBpK5ut-DbTCmJo6ppr1m0tXo1uqrcC-b2lmZVT5CzllKsN_Uv0DJpmXcCA2dDJqUqDhjkdMhHi8=" --out "%RAW%\card05.jpg"
"%NODE%" "%GEN%\fetch_photo.mjs" --url "https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGMWZwfj4jRuCDdxJhnER2a9bay5YlTkxIYQuApS6hvz8fhECIBFMkq7Gk0fxQKJjDdo-MHewCFOgox9LUkqFXdPAaqFE9wQGynAECwJFZobehNCTOAFtnhRU-Q6Oc9SQXNaL5v0C4Cz3swWQiiPEOjOJqDxNHy2Ki-7aFjzD084LL1dX-CrRJCT4iUhGdptK-EUi3vrvK2lthsTIwP" --out "%RAW%\card06.jpg"

echo.
echo 2/3 Removing old typographic PNGs and rendering 6 photo/quote cards...
del /q "%OUT%\*.png" 2>nul
"%NODE%" "%GEN%\render_cards.mjs" --input "%OUT%\cards.json" --out "%OUT%"

echo.
echo 3/3 Rendering 2 vertical 9:16 Reels video cards...
"%NODE%" "%GEN%\render_videocards.mjs" --input "%OUT%\cards.json" --out "%OUT%"

echo.
echo Done! Check %OUT% for the 6 PNGs, 2 MP4s, and captions.md.
pause
