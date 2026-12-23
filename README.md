# Currency Converter | แปลงสกุลเงิน
เวอร์ชัน 2.0 — Full-stack React + TypeScript + Vite + Vercel Functions พร้อม Java Spring Boot สำหรับฝึกเขียน REST API

## ฟังก์ชัน
- แปลง 12 สกุลเงิน: USD, THB, EUR, JPY, GBP, CNY, KRW, SGD, AUD, CAD, MYR, VND
- ดึงอัตราอ้างอิงล่าสุดจาก Frankfurter API v2 โดยไม่ต้องใส่ API key
- แสดงผลโดยประมาณทันที, สลับสกุลเงิน, เลือกจำนวนเงินด่วน, รีเฟรชอัตรา
- ตรวจสอบ input ทั้ง client และ server; แปลงด้วย decimal arithmetic และปัดเศษสองตำแหน่ง
- เก็บประวัติ 50 รายการล่าสุดและลบแต่ละรายการได้
- รองรับมือถือและคอมพิวเตอร์
- โหมด Vercel: frontend และ REST API อยู่โดเมนเดียวกัน ไม่ต้องตั้ง CORS หรือ Java
- โหมด Java: เลือกเชื่อมกับ Spring Boot + H2 ได้ด้วยตัวแปร VITE_API_URL

> อัตรา Frankfurter เป็นอัตราอ้างอิงรายวัน ไม่ใช่ราคาซื้อขายจริงหรือราคาแบบเรียลไทม์ ไม่รับประกันความพร้อมใช้งานของผู้ให้บริการภายนอก

## โครงสร้างไฟล์
```text
currency-converter/
├── api/                   # Vercel Functions (Node.js)
│   ├── health.js
│   ├── rate.js
│   └── convert.js
├── server/                # REST handlers, validation, exchange service
│   ├── exchange.js
│   └── http.js
├── shared/                # รายชื่อสกุลเงินและการคำนวณร่วม
│   ├── currencies.js
│   └── money.js
├── frontend/
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── App.tsx
│   │   ├── api.ts
│   │   ├── main.tsx
│   │   └── styles.css
│   └── index.html
├── backend/               # Java Spring Boot (ตัวเลือก)
│   ├── src/
│   ├── pom.xml
│   └── Dockerfile
├── tests/api.test.js
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.js
├── vercel.json
├── render.yaml            # ตัวเลือกสำหรับ Java Backend บน Render
├── .env.example
├── .gitignore
└── README.md
```

## 1. ติดตั้งและรันบนเครื่อง (Windows / VS Code)

ติดตั้ง Node.js 22 หรือ 24 จาก https://nodejs.org/ และ Git จาก https://git-scm.com/
แตก ZIP แล้วเปิดโฟลเดอร์ **currency-converter** ใน VS Code (โฟลเดอร์ที่มี package.json และ vercel.json) จากนั้นเปิด Terminal:

```powershell
node -v
npm -v
npm install
npm run build
npm ci
npm run dev
```

เปิด http://localhost:5173
ตรวจสอบ API ที่ http://localhost:5173/api/health

ไม่ต้องรัน Java, Maven หรือเซิร์ฟเวอร์อีกตัวในโหมดหลัก Vite จะใช้ REST handlers ชุดเดียวกับ Vercel ระหว่างการพัฒนา

### ทดสอบและ build
```powershell
npm install
npm run build
npm run preview
npm run dev 
```

เปิด http://localhost:4173 หลัง build แล้ว
output อยู่ที่ frontend/dist
การ build ไม่จำเป็นต้องเรียก Frankfurter API สำเร็จ เพราะเว็บไซต์ดึงอัตราเมื่อผู้ใช้เปิดหน้าเว็บ

## 2. Deploy ขึ้น Vercel ผ่าน GitHub (แนะนำ)

1. สร้าง repository เปล่าใน GitHub เช่น currency-converter
2. เปิด Terminal ที่โฟลเดอร์ currency-converter (ไม่ใช่ frontend หรือ backend)
3. รันคำสั่งต่อไปนี้ โดยแทน YOUR_USERNAME ด้วยชื่อ GitHub ของคุณ

```powershell
git init
git add .
git commit -m "Improve currency converter for Vercel"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/currency-converter.git
git push -u origin main
```

หากโปรเจกต์มี origin อยู่แล้ว ให้ตรวจสอบด้วย git remote -v และใช้ git remote set-url origin URL แทน git remote add

4. เปิด https://vercel.com/new แล้วเลือก Import Git Repository และเลือก repository ที่เพิ่ง push
5. ตรวจสอบการตั้งค่า:

| Setting | Value |
|---|---|
| Framework Preset | Vite |
| Root Directory | ./ (root ของ repository ที่มี vercel.json) |
| Node.js Version | 22.x หรือ 24.x |
| Install Command | npm ci |
| Build Command | npm run build |
| Output Directory | frontend/dist |
| Environment Variables | ไม่ต้องตั้งค่าในโหมดหลัก |

vercel.json ตั้งค่า build และ output ไว้แล้ว ไม่จำเป็นต้องแก้ Override หากค่าเหล่านี้ตรงกับไฟล์
**สำคัญ:** ถ้าเคย deploy โปรเจกต์เก่าไว้โดยตั้ง Root Directory เป็น frontend ให้เปลี่ยนเป็น ./ ก่อน redeploy
หากตั้ง VITE_API_URL เป็น localhost จาก deployment เก่า ให้ลบ Environment Variable นั้นใน Vercel และ Redeploy
6. กด Deploy
7. เมื่อ deployment สำเร็จ ให้เปิดโดเมน .vercel.app ที่ Vercel สร้าง และทดสอบ /api/health, การแปลง, บันทึกและลบประวัติ

### Deploy ผ่าน Vercel CLI (อีกวิธีหนึ่ง)
รันจาก root โปรเจกต์:
```powershell
npx vercel@latest login
npx vercel@latest
npx vercel@latest --prod
```
เลือกโฟลเดอร์ปัจจุบันและยืนยันค่าตามตาราง อย่าเลือก frontend/
ต้องมีบัญชี Vercel และสิทธิ์สร้างโปรเจกต์

## 3. REST API (Vercel Functions)

| Method | Path | หน้าที่ |
|---|---|---|
| GET | /api/health | ตรวจสอบสถานะ runtime |
| GET | /api/rate?from=USD&to=THB | ดึงอัตราอ้างอิง |
| POST | /api/convert | คำนวณเงินตามอัตราและคืนรายการ |
 
POST /api/convert ใช้ Content-Type: application/json

```json
{"amount":100,"from":"USD","to":"THB"}
```

จำนวนเงินขั้นต่ำ 0.01 สูงสุด 1,000,000,000,000 มีทศนิยมไม่เกิน 2 ตำแหน่ง
result ของ Node API เป็น string ที่มีทศนิยมสองตำแหน่งเพื่อไม่ให้สูญเสียความแม่นยำเมื่อผลลัพธ์มีขนาดใหญ่
HTTP status: 200 สำเร็จ, 201 สร้างผลคำนวณ, 400 input ไม่ถูกต้อง, 405 method ไม่ถูกต้อง, 413 body ใหญ่เกิน, 415 content type ไม่ถูกต้อง, 502 ผู้ให้บริการอัตราไม่พร้อม
GET /api/health เป็นการตรวจสอบว่าโปรแกรมพร้อมรับ request ไม่ได้ตรวจอัตราจากผู้ให้บริการภายนอก

โหมด Vercel เก็บประวัติใน localStorage ของเบราว์เซอร์ ไม่ใช้ database บนเซิร์ฟเวอร์ ประวัติยังอยู่เมื่อรีเฟรชและกลับมาเปิดเว็บไซต์เดิม แต่ไม่ซิงค์ระหว่างเครื่อง หรือโดเมน และอาจหายเมื่อเคลียร์ข้อมูลเว็บไซต์
Cache อัตราใช้หน่วยความจำระยะสั้น (5 นาที) ต่อ instance ไม่ใช่ฐานข้อมูลถาวร

## 4. ทางเลือก: ใช้ Java Spring Boot + H2

Java Backend เดิมยังอยู่ใน backend/ เพื่อฝึก Java 21, Maven, JPA และ REST API
ติดตั้ง JDK 21 และ Maven 3.9 ขึ้นไป แล้วรัน:

Terminal 1:
```powershell
cd backend
mvn test
mvn spring-boot:run
```
Backend: http://localhost:8080/api/health

Terminal 2 ที่ root:
```powershell
Copy-Item .env.example .env.local
```
แก้ .env.local โดยเพิ่มบรรทัดนี้ (ไม่มี #):
```dotenv
VITE_API_URL=http://localhost:8080
```
จากนั้น:
```powershell
npm install
npm run build
npm run dev
```

Java Mode ใช้ API /api/history และ DELETE /api/history/{id} ของ Java Backend โดยแยกประวัติด้วย Client UUID ไม่ใช่ระบบ login/authentication
ค่าเริ่มต้น H2 เป็น in-memory และหายเมื่อ restart
ถ้าต้องการ H2 แบบ local file ให้กำหนด DB_URL เป็น jdbc:h2:file:./data/converter ก่อนรัน Maven
CORS_ORIGINS ค่าเริ่มต้นเป็น localhost:5173 และ localhost:4173

### Deploy Java แยกจาก Vercel (ตัวเลือกเท่านั้น)
ใช้ Render หรือบริการที่รองรับ Docker/JDK โดยกำหนด rootDir = backend และ runtime Docker (render.yaml เป็นตัวอย่าง)
กำหนด CORS_ORIGINS เป็น HTTPS URL ของ frontend จริง เช่น https://YOUR-PROJECT.vercel.app
ใน Vercel เพิ่ม environment variable VITE_API_URL เป็น HTTPS URL ของ Java Backend จริง จากนั้น Redeploy
อย่าตั้ง VITE_API_URL เป็น localhost บน Vercel
โหมดนี้ต้องดูแล backend แยกเองและต้องใช้ฐานข้อมูลถาวรที่เหมาะสมหากต้องเก็บประวัติข้าม restart

## 5. แก้ปัญหาเบื้องต้น

| อาการ | วิธีแก้ |
|---|---|
| npm: command not found | ติดตั้ง Node.js แล้วเปิด Terminal ใหม่ |
| npm ci ไม่สำเร็จ | ตรวจ Node.js 22/24 และการเชื่อมต่อ npm registry |
| Port 5173 ถูกใช้งาน | ปิด process ของ Vite ที่เปิดค้าง |
| Vercel Build Failed / หา package.json ไม่พบ | ตั้ง Root Directory ให้เป็นโฟลเดอร์ที่มี package.json |
| เปิดเว็บได้แต่ /api/health 404 | ตรวจ root directory และไฟล์ api/ บน GitHub |
| Failed to fetch / localhost:8080 | ลบ VITE_API_URL จาก Vercel แล้ว Redeploy หรือใส่ Java HTTPS URL ที่ใช้งานได้ |
| ใช้ Java แล้ว CORS error | ตั้ง CORS_ORIGINS เป็น origin ของ frontend ที่ตรงกัน |
| ไม่มีอัตราแลกเปลี่ยน | ตรวจเครือข่ายและสถานะ Frankfurter; ลองรีเฟรช |
| ประวัติหาย | ตรวจ browser/site เดิม, Private mode, localStorage; ใน Java default H2 จะหายเมื่อ restart |

## แหล่งอ้างอิง
- Frankfurter API: https://frankfurter.dev/
- Vercel Functions: https://vercel.com/docs/functions/runtimes/node-js
- Vercel config: https://vercel.com/docs/project-configuration/vercel-json
- Vite: https://vite.dev/
