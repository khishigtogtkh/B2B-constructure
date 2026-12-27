# Барилга — барилгын материалын B2B дэлгүүр

Байгууллагууд бараагаа сонгож захиалаад, нэхэмжлэхээр төлж, агуулахаас авдаг онлайн дэлгүүр.

| Хэсэг | Хавтас | Хаяг (өөрийн компьютерт) |
|---|---|---|
| Дэлгүүр (Next.js 16) | `apps/storefront` | http://localhost:8000 |
| Dashboard ба API (Medusa 2) | `apps/backend` | http://localhost:9000/app |

- [Эхний удаа ажиллуулах](#эхний-удаа-ажиллуулах)
- [Дараагийн удаа ажиллуулах](#дараагийн-удаа-ажиллуулах)
- [Түгээмэл алдаа](#түгээмэл-алдаа)
- [Тохиргоо](#тохиргоо)
- [Командууд](#командууд)

## Эхний удаа ажиллуулах

### 1. Хэрэгтэй програм

| Програм | Хувилбар | Шалгах команд |
|---|---|---|
| [Git](https://git-scm.com) | | `git --version` |
| [Node.js](https://nodejs.org) | 22.23.4 ба түүнээс дээш | `node -v` |
| [pnpm](https://pnpm.io) | 9.15.0 | `pnpm -v` |
| [Docker](https://www.docker.com) | | `docker -v` |

pnpm байхгүй бол:

```bash
npm install -g pnpm@9.15.0
```

Windows дээр [WSL](https://learn.microsoft.com/windows/wsl/install) дотор ажиллуулахыг зөвлөж байна. Доорх командууд Linux, macOS, WSL-д зориулагдсан.

### 2. Кодоо татах

```bash
git clone https://github.com/khishigtogtkh/B2B-constructure.git
cd B2B-constructure
pnpm install
```

### 3. Өгөгдлийн сан, Redis асаах

```bash
docker run -d --name barilga-db -e POSTGRES_USER=barilga -e POSTGRES_PASSWORD=barilga -e POSTGRES_DB=barilga -p 127.0.0.1:5440:5432 -v barilga-db:/var/lib/postgresql/data postgres:16
docker run -d --name barilga-redis -p 127.0.0.1:6390:6379 redis:7-alpine
```

### 4. Backend тохируулах

```bash
cp apps/backend/.env.template apps/backend/.env
```

`apps/backend/.env` файлыг нээж дараах мөрүүдийг бөглөнө. Бусдыг нь хэвээр үлдээнэ.

```bash
DATABASE_URL=postgres://barilga:barilga@localhost:5440/barilga
REDIS_URL=redis://localhost:6390
JWT_SECRET=
COOKIE_SECRET=
ADMIN_EMAIL=
ADMIN_PASSWORD=
```

- `JWT_SECRET`, `COOKIE_SECRET` — `openssl rand -hex 32` командыг хоёр удаа ажиллуулж, гарсан утгыг тус бүрд нь тавина.
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` — dashboard-д нэвтрэх нэр, нууц үг. Нууц үг 12-оос дээш тэмдэгттэй, `$`, `#`, хашилтгүй байна.

### 5. Өгөгдлийн сан бэлдэх

```bash
cd apps/backend
pnpm medusa db:migrate
cd ../..
```

Хоосон санд төгрөг, Монгол бүс, агуулах, dashboard-ын цэс, админ үүснэ. Бараа, ангилал үүсэхгүй.

Төгсгөлд нь дэлгүүрийн түлхүүр хэвлэгдэнэ. **Үүнийг хуулж аваарай:**

```text
Дэлгүүрийн .env файлд: NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=pk_...
```

### 6. Дэлгүүр тохируулах

```bash
cp apps/storefront/.env.template apps/storefront/.env.local
```

`apps/storefront/.env.local` файлд хуулж авсан түлхүүрээ тавина:

```bash
NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=pk_...
```

### 7. Ажиллуулах

Төслийн үндсэн хавтаснаас:

```bash
pnpm dev
```

Хоёр хаяг нээгдэх хүртэл хүлээнэ. Эхний удаа арай удаан асна.

- Дэлгүүр: http://localhost:8000
- Dashboard: http://localhost:9000/app. `.env` дэх `ADMIN_EMAIL`, `ADMIN_PASSWORD`-оор нэвтэрнэ.

### 8. Анхны мэдээллээ оруулах

Шинэ дэлгүүр хоосон байна. Dashboard дээр:

1. **Нэхэмжлэхийн мэдээлэл** — борлуулагчийн нэр, регистр, данс зэрэг 7 талбарыг бөглөнө. Бөглөөгүй бол PDF нэхэмжлэх гарахгүй.
2. **Ангилал, бараа** нэмнэ.

Алхам бүрийг [Dashboard ашиглах заавар](docs/dashboard-zaavar.mn.md)-аас үзнэ үү. Туршихад жишээ ангилал хэрэгтэй бол:

```bash
cd apps/backend
pnpm medusa exec ./src/scripts/seed-categories.ts
```

## Дараагийн удаа ажиллуулах

```bash
docker start barilga-db barilga-redis
pnpm dev
```

GitHub-аас шинэ код татсаны дараа:

```bash
git pull
pnpm install
cd apps/backend
pnpm medusa db:migrate
```

## Түгээмэл алдаа

| Юу болсон | Яах вэ |
|---|---|
| `Unsupported engine` | Node.js-ийн хувилбар хуучин. 22.23.4 ба түүнээс дээшийг суулгана |
| `port is already allocated` | Порт өөр програмд ашиглагдаж байна. `docker run` команд дахь `5440` эсвэл `6390`-ийг өөр тоогоор сольж, `.env` дээр мөн адил солино |
| `ECONNREFUSED` | Сан эсвэл Redis асаагүй. `docker start barilga-db barilga-redis` |
| Дэлгүүр «Алдаа гарлаа» гэнэ | Backend асаагүй эсвэл `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` буруу. Түлхүүрээ засаад `pnpm dev`-ийг дахин асаана |
| Dashboard-д нэвтэрч чадахгүй | `.env` дэх нэр, нууц үгээ шалгаад `apps/backend` дотор `pnpm admin:setup` ажиллуулна. 10 удаа буруу оруулбал 15 минут түгжинэ |
| Нууц үг сэргээх имэйл ирэхгүй | Имэйл холбогдоогүй. Хөгжүүлэлтийн үед холбоос нь `pnpm dev` ажиллаж буй цонхонд хэвлэгдэнэ |

## Тохиргоо

### Backend — `apps/backend/.env`

| Хувьсагч | Тайлбар |
|---|---|
| `DATABASE_URL` | PostgreSQL-ийн хаяг |
| `REDIS_URL` | Redis-ийн хаяг. Event, workflow, түгжээ, нэвтрэлтийг хадгална |
| `JWT_SECRET`, `COOKIE_SECRET` | Нэвтрэлтийг хамгаалах нууц утга |
| `STORE_CORS`, `ADMIN_CORS`, `AUTH_CORS` | API-д хандах зөвшөөрөлтэй хаягууд. `STORE_CORS`-ийн эхнийх нь имэйл дэх холбоосонд ашиглагдана |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Dashboard-ын нэвтрэлт. Сольсны дараа `pnpm admin:setup` ажиллуулна |
| `MEDUSA_BACKEND_URL` | Backend-ийн нээлттэй хаяг. Зургийн URL-д ордог тул production дээр бараа оруулахаас өмнө тавина |
| `IMAGES_DIR` | Зургийн хавтас. Хоосон бол `apps/storefront/public/images` |

### Дэлгүүр — `apps/storefront/.env.local`

| Хувьсагч | Тайлбар |
|---|---|
| `NEXT_PUBLIC_MEDUSA_BACKEND_URL` | Backend-ийн хаяг |
| `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` | Дэлгүүрийн түлхүүр, заавал |
| `NEXT_PUBLIC_BASE_URL` | Дэлгүүрийн нээлттэй хаяг |
| `NEXT_PUBLIC_DEFAULT_REGION` | Үндсэн бүс, `mn` |
| `NEXT_PUBLIC_STORE_PHONE`, `_EMAIL`, `_ADDRESS`, `_HOURS`, `_FACEBOOK`, `_INSTAGRAM` | Footer болон «Холбоо барих» хуудасны мэдээлэл. Хоосон бол харагдахгүй |

`NEXT_PUBLIC_` хувьсагчийг production дээр build хийхээс **өмнө** тавина. `.env`, `.env.local` файлыг GitHub руу оруулж болохгүй.

### Зураг

Dashboard-аас оруулсан зураг `apps/storefront/public/images`-д, URL нь өгөгдлийн санд хадгалагдана. Серверт шинэ хувилбар тавихдаа энэ хавтсыг устгахгүй, өгөгдлийн сантай хамт нөөцөлж байх ёстой.

## Командууд

| Команд | Хаанаас | Үүрэг |
|---|---|---|
| `pnpm dev` | Үндсэн хавтас | Дэлгүүр, backend-ийг хамт асаах |
| `pnpm build` | Үндсэн хавтас | Production build хийх. Backend асаалттай байх ёстой |
| `pnpm lint` | Үндсэн хавтас | Кодын дүрэм шалгах |
| `pnpm medusa db:migrate` | `apps/backend` | Өгөгдлийн сангийн бүтцийг шинэчлэх |
| `pnpm admin:setup` | `apps/backend` | Админы нэвтрэлтийг `.env`-ээс шинэчлэх |

## Баримт бичиг

- [Dashboard ашиглах заавар](docs/dashboard-zaavar.mn.md)
- [Дэлгүүрийг хөгжүүлэх дараалал](docs/construction-b2b.mn.md)
- [Каталогийн цэс, дэд ангиллын төлөвлөгөө](docs/category-navigation-plan.mn.md)
- [Medusa-гийн баримт бичиг](https://docs.medusajs.com)

[Medusa B2B Starter](https://github.com/medusajs/b2b-starter-medusa) дээр суурилсан. Storefront-ийн MIT лицензийг [LICENSE](apps/storefront/LICENSE) файлаас үзнэ үү.
