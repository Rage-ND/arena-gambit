ARENA GAMBIT - ONLINE (menülü sürüm)

Menü: HOST ROOM (oda kur: kod + şifre) · ENTER ROOM (kod + şifre ile gir) · VS BOTS (bota karşı, sunucu gerekmez)

ÖNEMLİ: Farklı internetlerdeki iki kişi için sunucunun herkesin ulaşabildiği bir adreste çalışması gerekir.
En kolayı ücretsiz Render'a yüklemek (bilgisayarın açık kalması gerekmez):
 1) Bu klasörü GitHub'a bir repo olarak yükle.
 2) render.com > New > Web Service > repoyu seç. (render.yaml hazır; Build: npm install, Start: npm start)
 3) Çıkan https://....onrender.com adresini ikiniz de açın. Biri HOST ROOM, diğeri ENTER ROOM.
 (Ücretsiz planda sunucu boştayken uyur, ilk açılış ~1 dk sürebilir.)
Alternatif: kendi bilgisayarında  npm install && npm start, sonra  npx cloudflared tunnel --url http://localhost:3000
ile çıkan https adresini arkadaşına ver.
Sadece VS BOTS için: npm start ve http://localhost:3000 yeterli.
