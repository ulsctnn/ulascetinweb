# Ulaş Çetin — Portfolio

Modern developer portfolio for **Ulaş Çetin** (Software Developer / Yazılım Geliştirici).

- **Frontend:** HTML, CSS, vanilla JavaScript — dark theme, smooth animations, fully responsive, English/Turkish language switcher.
- **Backend:** Python FastAPI — receives the contact form, persists messages to SQLite.
- **Admin Panel:** Lightweight password-protected dashboard at `/admin` to view, mark-as-read, and delete contact messages.

---

## Project Structure

```
ulasweb/
├── backend/
│   ├── __init__.py
│   ├── main.py            # FastAPI app, routes, static mounts
│   ├── database.py        # SQLite connection + schema bootstrap
│   └── schemas.py         # Pydantic request/response models
├── frontend/
│   ├── index.html         # Public portfolio
│   ├── admin.html         # Admin login + dashboard
│   ├── css/
│   │   ├── style.css
│   │   └── admin.css
│   └── js/
│       ├── translations.js  # EN/TR dictionaries
│       ├── script.js        # i18n, animations, contact form
│       └── admin.js         # Admin login + message management
├── data/                  # SQLite db lives here (auto-created, gitignored)
├── requirements.txt
├── .gitignore
└── README.md
```

---

## Quick Start

### 1. Create a virtual environment

```bash
python -m venv .venv
```

Activate it:

- **Windows (PowerShell):** `.venv\Scripts\Activate.ps1`
- **Windows (cmd):** `.venv\Scripts\activate.bat`
- **macOS / Linux:** `source .venv/bin/activate`

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. (Optional) Configure admin credentials

By default the admin login is `admin` / `admin`. Override with environment variables:

**Windows (PowerShell):**
```powershell
$env:ADMIN_USERNAME = "ulas"
$env:ADMIN_PASSWORD = "a-strong-password"
```

**macOS / Linux:**
```bash
export ADMIN_USERNAME=ulas
export ADMIN_PASSWORD=a-strong-password
```

### 4. Run the server

```bash
uvicorn backend.main:app --reload
```

Then open:

- **Portfolio:** http://127.0.0.1:8000/
- **Admin Panel:** http://127.0.0.1:8000/admin
- **API Docs (Swagger):** http://127.0.0.1:8000/docs

The SQLite database is created automatically on first run at `data/ulasweb.db`.

---

## Features

### Language Switcher (EN / TR)
Toggle in the navigation bar. The selection is persisted in `localStorage`. All major content uses `data-i18n` attributes resolved from `frontend/js/translations.js`.

### Contact Form
- `POST /api/contact` — public endpoint, validated by Pydantic (`name`, `email`, optional `subject`, `message`).
- Stored in `contact_messages` table with `created_at` and `is_read` fields.

### Admin Panel
- Protected by HTTP Basic Auth.
- View all messages (newest first), with stats (total / unread / today).
- Search across name, email, subject, and message body.
- Mark as read or delete.

### Endpoints

| Method | Path                                    | Auth | Description           |
|-------:|-----------------------------------------|:----:|-----------------------|
| POST   | `/api/contact`                          |  —   | Submit contact form   |
| GET    | `/api/admin/messages`                   | Basic | List all messages    |
| POST   | `/api/admin/messages/{id}/read`         | Basic | Mark as read         |
| DELETE | `/api/admin/messages/{id}`              | Basic | Delete a message     |
| GET    | `/api/health`                           |  —   | Health check          |

---

## Contact

- **Email:** [ulascetinbusiness@gmail.com](mailto:ulascetinbusiness@gmail.com)
- **GitHub:** [github.com/ulsctnn](https://github.com/ulsctnn)
- **LinkedIn:** [linkedin.com/in/ulaş-çetin](https://www.linkedin.com/in/ula%C5%9F-%C3%A7etin-2462a0305/)
