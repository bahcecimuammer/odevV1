# Ödev Defterim · Vercel kurulumu

Bu klasör, Ödev Defterim’in bağımsız Next.js sürümüdür. Öğretmen, öğrenci ve veli ekranları, toplu öğrenci ekleme, ödev verme, öğrenci silme, kontrol ekranı ve üç demo girişi dahildir. Gerçek kullanıcılar e-posta ve şifreyle giriş yapar. Yeni üyelikte şifre en az 6 karakter olmalıdır. Supabase projenizin e-posta sağlayıcı ayarlarında minimum şifre uzunluğunu da 6 olarak ayarlayın. ChatGPT hesabı gerekmez.

Demo hesapları Supabase kurulmadan kullanılabilir. Giriş panelinde **Demo** sekmesini seçin. Örnek sınıf ve değişiklikler aynı tarayıcı profilinde saklanır. Gerçek hesaplar için aşağıdaki Supabase kurulumu gerekir.

## 1. Dosyaları GitHub’a ekleyin

ZIP’i bilgisayarınıza çıkarın. Mevcut bahcecimuammer/-dev deponuzun ana sayfasında **Add file → Upload files** seçin. ZIP’in içindeki **odev-vercel** klasörünü bütün olarak sürükleyip **Commit changes** ile kaydedin. Depoda **odev-vercel/package.json** ve **odev-vercel/sql/kurulum.sql** yollarını görmelisiniz. Eski proje dosyalarını silemenize gerek yok.

## 2. Supabase projesini hazırlayın

1. Supabase’de yeni bir proje oluşturun. Veritabanı şifresini kaydedin.
2. **SQL Editor → New query** açın. Bu paketteki **sql/kurulum.sql** dosyasının tamamını yapıştırıp **Run** seçin. Tablolar ayrı bir **odev** şemasında oluşturulur. Şemayı Data API üzerinden erişime açmanız gerekmez.
3. **Authentication → Sign In / Providers** bölümünde **Email** ve e-posta doğrulamasını (**Confirm email**) etkinleştirin. Öğrenci ve veli kayıtları doğrulanan e-posta adresleriyle eşleştirilir.
4. Gerçek öğrencilere ve velilere kayıt doğrulama e-postaları göndermek için Supabase Auth’un e-posta gönderim ayarlarında kendi SMTP sağlayıcınızı yapılandırın. Demo hesapları e-posta göndermez.
5. **Connect** penceresinden proje URL’sini, publishable key değerini ve **Transaction pooler** PostgreSQL bağlantı adresini alın. Bağlantı adresindeki şifre yer tutucusunu veritabanı şifrenizle değiştirin. Şifrede özel karakter varsa bağlantı adresinde URL kodlaması kullanın.

## 3. Vercel projesini ayarlayın

**Settings → Build and Deployment** bölümünde şu değerleri kullanın.

| Ayar | Değer |
|---|---|
| Root Directory | odev-vercel |
| Framework Preset | Next.js |
| Build Command | Varsayılan (npm run build) |
| Install Command | Varsayılan |
| Output Directory | Varsayılan (Override kapalı) |
| Node.js | 24.x |

Eski projeye özel build veya output override varsa kaldırın. **Settings → Environment Variables** bölümünde aşağıdaki üç değeri en az Production ortamına ekleyin. Preview üzerinde de deneyecekseniz Preview ortamını da seçin.

| Değişken | İçerik |
|---|---|
| DATABASE_URL | Supabase Connect ekranındaki Transaction pooler PostgreSQL URI’si. Genellikle 6543 portunu kullanır. TLS için URI’ye sslmode=require parametresini ekleyin. |
| SUPABASE_URL | Projenin HTTPS URL’si. Örnek biçim https://PROJE-REF.supabase.co |
| SUPABASE_PUBLISHABLE_KEY | Supabase projesinin publishable key değeri. |

Veritabanı şifresini yalnızca Vercel ayarlarına girin. Supabase service_role anahtarı gerekmez. Değerleri kaydedin ve son GitHub commit’ini yeniden dağıtın. Vercel’in verdiği HTTPS adresini Supabase **Authentication → URL Configuration → Site URL** alanına yazın. Kullanıcılar doğrulama bağlantısını açtıktan sonra seçtikleri rolde şifreleriyle giriş yapar.

## 4. İlk deneme

Üretim adresinde öğretmen panelini açıp **Demo** sekmesini seçin. Aynı tarayıcı profilinde öğrenci ve veli demolarına geçtiğinizde aynı deneme sınıfı kullanılır.

| Rol | Kullanıcı adı | Şifre |
|---|---|---|
| Öğretmen | demo | 1234 |
| Öğrenci | ogrenci | 1234 |
| Veli | veli | 1234 |

Öğrenci olarak **Tamamladım**, veli olarak **Kontrol ettim** seçin. Öğretmen panelinde **Ödev kontrolü** ekranından iki işareti görebilirsiniz. Gerçek sınıfta öğretmen, öğrencinin ve velinin kendi doğrulanmış e-posta adreslerini sınıf listesine kaydeder.

## Yerel geliştirme

Node.js 24 ile bu klasörde npm ci çalıştırın. Üç değişkeni .env.local dosyasına ekleyip npm run dev komutunu çalıştırın. Windows PowerShell betik yürütmesini engelliyorsa npm.cmd ci ve npm.cmd run dev kullanabilirsiniz.

## Veriler

Bu sürüm kendi Supabase veritabanını kullanır. Sites sürümündeki canlı hesaplar, sınıflar ve ödevler otomatik aktarılmaz. Demo verileri ilk kullanımda oluşturulur.

## Kaynaklar

- https://supabase.com/docs/guides/database/connecting-to-postgres
- https://supabase.com/docs/guides/auth/passwords
- https://supabase.com/docs/guides/auth/auth-smtp
- https://vercel.com/docs/builds/configure-a-build
