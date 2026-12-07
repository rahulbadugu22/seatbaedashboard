# 🎬 Seatbae Dashboard & QR Sticker Generation Engine

Seatbae Dashboard is the complete management and Kitchen Display System (KDS) portal for movie theatres. It enables staff and kitchen attendants to process seat snack orders in real time and generate printable QR code stickers for every seat and concession counter.

---

## 📁 Project Structure

```
seatbae-dashboard/
├── public/
│   └── seatbae-logo.jpg     # Seatbae official logo
├── src/
│   ├── App.jsx              # Complete Admin Portal & QR Sticker Generator
│   ├── index.css            # Dark cinema UI & Print stylesheet for sticker sheets
│   └── main.jsx
├── index.html
├── vite.config.js           # Port 5174 with proxy to backend
├── run-dashboard.bat        # 1-click launcher for dashboard
└── package.json
```

---

## ⚡ Core Dashboard Modules

### 1. 🍳 Live Kitchen Display System (KDS)
- Real-time orders incoming directly from movie seats
- Sound notification chime on incoming orders
- Status filters: `All`, `Pending / Preparing`, `Out for Delivery`, `Delivered`
- Filter by Screen (Screen 1, Screen 2, Screen 3, Counter)
- One-click workflow actions:
  - `Send to Seat (Out for Delivery)` -> updates live on customer's phone instantly
  - `Mark Delivered to Seat`

### 2. 🖨️ Dual-Mode QR Code Sticker Generator Hub
- **Type A: Seat QR Code Stickers**:
  - Select Screen (e.g. Screen 2 - IMAX Laser 4K)
  - Select Row (Row A - H) & Seat Number (1 - 20)
  - Live realistic sticker preview with Seatbae logo, theatre branding, high-res scannable QR code, and bold seat pill badge (`Screen 2 • Row F • Seat 12`)
  - **Batch Sticker Sheet Generator**: One-click generate full sheet of 90+ stickers for printing on A4 sticker paper (`window.print` ready layout)
  - Download individual PNG sticker
- **Type B: Counter Standee QR Stickers**:
  - Encodes dynamic URL (`/?mode=counter`) allowing customers to order from the lobby and select their seat or choose counter pickup

### 3. 🍿 Menu & Dynamic Pricing Manager
- Add/Edit cinema snacks with images, descriptions, and portions
- Live dynamic pricing & discounted strike-through pricing
- Diet classification: Vegetarian / Non-Vegetarian
- One-click Stock Status switch: `IN STOCK` / `SOLD OUT` (instantly prevents sold-out snacks from being ordered)

### 4. 💺 Screens & Auditorium Setup
- Configure auditoriums (Dolby Atmos, IMAX, Gold Class)
- Row counts and seating capacities

### 5. 📊 Sales & Concession Analytics
- Today's Revenue (₹)
- Active orders count
- Top-selling snacks breakdown
- Screen-wise concession sales volume

### 6. ⚙️ Theatre Profile Settings
- Theatre Name, Tagline ("Powered by Seatbae")
- Location, Support Phone
- GST Rate % and Seat Delivery charges

---

## 🚀 Running the Dashboard

```powershell
cd seatbae-dashboard
npm run dev
# Runs on http://localhost:5174
```
