# Result Management System

A simple, mobile-friendly web application for managing student results in a single school, single class environment.

## Features

- **Role-based Access Control**: Admin, Teacher, and Student roles
- **Teacher Features**:
  - Upload marks per subject, per term
  - View all students
  - Bulk upload via CSV
  - Export marks to CSV
  - Multiple subjects per teacher support

- **Student Features**:
  - View marks and results
  - View results by term
  - See total marks and percentage
  - Export results to CSV

- **Admin Features**:
  - Manage users (create, delete)
  - Manage subjects
  - Manage terms
  - Assign subjects to teachers
  - View audit logs

## Tech Stack

- **Frontend**: React 18 + Vite
- **Backend**: Node.js + Express
- **Database**: SQLite (can be easily switched to PostgreSQL)
- **Authentication**: JWT tokens

## Project Structure

```
.
├── backend/
│   ├── database/
│   │   ├── schema.sql          # Database schema
│   │   └── db.js               # Database connection
│   ├── middleware/
│   │   └── auth.js             # Authentication middleware
│   ├── routes/
│   │   ├── auth.js             # Authentication routes
│   │   ├── admin.js            # Admin routes
│   │   ├── teachers.js         # Teacher routes
│   │   ├── students.js         # Student routes
│   │   └── csv.js              # CSV import/export routes
│   └── server.js               # Express server
├── frontend/
│   ├── src/
│   │   ├── components/         # React components
│   │   ├── context/            # React context (Auth)
│   │   ├── pages/              # Page components
│   │   ├── utils/              # Utility functions
│   │   └── App.jsx             # Main app component
│   └── package.json
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. **Clone or navigate to the project directory**

2. **Install all dependencies**:
   ```bash
   npm run install:all
   ```
   
   Or install separately:
   ```bash
   # Install root dependencies
   npm install
   
   # Install backend dependencies
   cd backend
   npm install
   
   # Install frontend dependencies
   cd ../frontend
   npm install
   ```

3. **Set up environment variables** (optional):
   
   Create `backend/.env` file:
   ```env
   PORT=5000
   JWT_SECRET=your-secret-key-change-in-production
   NODE_ENV=development
   ```
   
   If you don't create `.env`, the app will use default values.

4. **Start the development servers**:
   
   From the root directory:
   ```bash
   npm run dev
   ```
   
   Or start separately:
   ```bash
   # Terminal 1 - Backend
   cd backend
   npm run dev
   
   # Terminal 2 - Frontend
   cd frontend
   npm run dev
   ```

5. **Access the application**:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

### Default Login Credentials

- **Username**: `admin`
- **Password**: `admin123`
- **Role**: Admin

**⚠️ Important**: Change the default admin password after first login!

## Database

The application uses SQLite by default (for easy setup). The database file will be created automatically at `backend/database/result_management.db` when you first run the server.

### Switching to PostgreSQL

To use PostgreSQL instead of SQLite:

1. Install PostgreSQL and create a database
2. Update `backend/database/db.js` to use PostgreSQL (pg library)
3. Update the schema in `backend/database/schema.sql` to use PostgreSQL syntax
4. Update connection string in environment variables

## Usage Guide

### For Administrators

1. **Create Users**:
   - Go to Admin Dashboard → Users tab
   - Click "Create User"
   - Fill in details (username, email, password, role)
   - For teachers: provide Employee ID
   - For students: provide Roll No, Class, Section

2. **Create Subjects**:
   - Go to Admin Dashboard → Subjects tab
   - Click "Create Subject"
   - Enter Subject Code, Name, and Max Marks

3. **Create Terms**:
   - Go to Admin Dashboard → Terms tab
   - Click "Create Term"
   - Enter Term Name, Start Date, End Date

4. **Assign Subjects to Teachers**:
   - Go to Admin Dashboard → Subjects tab
   - Scroll to "Assign Subjects to Teachers"
   - Check the subjects each teacher should handle

### For Teachers

1. **Upload Marks**:
   - Select Subject and Term
   - Click "Upload Marks"
   - Enter student, marks obtained, and optional remark
   - Click "Upload"

2. **Bulk Upload via CSV**:
   - Prepare CSV file with columns: `roll_no`, `marks` (or `marks_obtained`), `out_of` (optional), `remark` (optional)
   - Select Subject and Term
   - Click "Import CSV"
   - Choose your CSV file

3. **Export Marks**:
   - Select Subject and Term
   - Click "Export CSV"
   - Download the CSV file

### For Students

1. **View Results**:
   - Select a Term from dropdown
   - View all subject marks
   - See total marks and percentage at the bottom

2. **Export Results**:
   - Select a Term
   - Click "Export Results (CSV)"
   - Download your results

## CSV Import Format

For importing marks, your CSV should have the following columns:

```csv
roll_no,marks,out_of,remark
STU001,85,100,Good
STU002,92,100,Excellent
STU003,78,100,
```

**Column names can vary**: `roll_no` or `Roll No`, `marks` or `marks_obtained` or `Marks Obtained`, etc.

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/change-password` - Change password

### Admin
- `GET /api/admin/users` - Get all users
- `POST /api/admin/users` - Create user
- `PUT /api/admin/users/:id` - Update user
- `DELETE /api/admin/users/:id` - Delete user
- `GET /api/admin/subjects` - Get all subjects
- `POST /api/admin/subjects` - Create subject
- `PUT /api/admin/subjects/:id` - Update subject
- `DELETE /api/admin/subjects/:id` - Delete subject
- `GET /api/admin/terms` - Get all terms
- `POST /api/admin/terms` - Create term
- `PUT /api/admin/terms/:id` - Update term
- `DELETE /api/admin/terms/:id` - Delete term
- `POST /api/admin/teachers/:teacherId/subjects` - Assign subjects to teacher

### Teachers
- `GET /api/teachers/subjects` - Get teacher's subjects
- `GET /api/teachers/students` - Get all students
- `GET /api/teachers/marks` - Get marks (requires subjectId, termId)
- `POST /api/teachers/marks` - Upload marks
- `POST /api/teachers/marks/bulk` - Bulk upload marks

### Students
- `GET /api/students/marks` - Get student's marks (optional termId)
- `GET /api/students/terms` - Get all terms
- `GET /api/students/profile` - Get student profile

### CSV
- `POST /api/csv/import/marks` - Import marks from CSV
- `GET /api/csv/export/marks` - Export marks to CSV
- `GET /api/csv/export/student-results` - Export student results to CSV

## Production Deployment

### Build for Production

1. **Build frontend**:
   ```bash
   cd frontend
   npm run build
   ```
   
   This creates a `dist` folder with production-ready files.

2. **Serve frontend** (option 1 - serve from backend):
   - Copy `frontend/dist` contents to `backend/public`
   - Update `backend/server.js` to serve static files:
     ```javascript
     import path from 'path';
     import { fileURLToPath } from 'url';
     
     const __filename = fileURLToPath(import.meta.url);
     const __dirname = path.dirname(__filename);
     
     app.use(express.static(path.join(__dirname, 'public')));
     
     app.get('*', (req, res) => {
       res.sendFile(path.join(__dirname, 'public', 'index.html'));
     });
     ```

3. **Or use a separate web server** (option 2):
   - Deploy frontend to Vercel, Netlify, or similar
   - Deploy backend to Railway, Render, Heroku, or DigitalOcean
   - Update frontend API base URL to point to backend

### Environment Variables for Production

Set these in your production environment:

- `PORT` - Server port (default: 5000)
- `JWT_SECRET` - Strong secret key for JWT tokens
- `NODE_ENV` - Set to `production`

### Database Backups

For SQLite:
- Regularly backup `backend/database/result_management.db`

For PostgreSQL:
- Use pg_dump or managed database backup services

## Security Notes

- Change default admin password immediately
- Use strong JWT_SECRET in production
- Enable HTTPS in production
- Regularly backup database
- Keep dependencies updated

## Troubleshooting

### Database errors
- Ensure database directory exists and is writable
- Check file permissions

### Port already in use
- Change PORT in `.env` file
- Or kill the process using the port

### CORS errors
- Check that backend CORS is configured correctly
- Verify API base URL in frontend

## License

MIT

## Support

For issues or questions, please check the code comments or create an issue in the repository.

