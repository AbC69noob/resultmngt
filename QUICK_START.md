# Quick Start Guide

## Step 1: Install Dependencies

```bash
npm run install:all
```

This will install dependencies for root, backend, and frontend.

## Step 2: Start the Application

```bash
npm run dev
```

This starts both backend (port 5000) and frontend (port 3000) servers.

## Step 3: Access the Application

1. Open your browser and go to: **http://localhost:3000**
2. Login with default credentials:
   - **Username**: `admin`
   - **Password**: `admin123`

## Step 4: Initial Setup (as Admin)

1. **Create Subjects**:
   - Go to Admin Dashboard → Subjects tab
   - Click "Create Subject"
   - Example: Code: `MATH101`, Name: `Mathematics`, Max Marks: `100`

2. **Create Terms**:
   - Go to Admin Dashboard → Terms tab
   - Click "Create Term"
   - Example: Name: `Term 1 2025`, Start Date: `2025-01-01`, End Date: `2025-03-31`

3. **Create Teachers**:
   - Go to Admin Dashboard → Users tab
   - Click "Create User"
   - Select Role: `Teacher`
   - Fill in details including Employee ID
   - After creating, go to Subjects tab and assign subjects to the teacher

4. **Create Students**:
   - Go to Admin Dashboard → Users tab
   - Click "Create User"
   - Select Role: `Student`
   - Fill in details including Roll No, Class, and Section

## Step 5: Upload Marks (as Teacher)

1. Login as a teacher
2. Select a Subject and Term
3. Click "Upload Marks"
4. Enter student marks and click "Upload"

Or use CSV import:
1. Prepare CSV file (see CSV_TEMPLATE.md)
2. Select Subject and Term
3. Click "Import CSV"
4. Choose your CSV file

## Step 6: View Results (as Student)

1. Login as a student
2. Select a Term from dropdown
3. View all marks and percentage

## Troubleshooting

### Port Already in Use
If port 5000 or 3000 is already in use:
- Backend: Create `backend/.env` file with `PORT=5001` (or any available port)
- Frontend: Update `frontend/vite.config.js` server port

### Database Errors
- Ensure `backend/database/` directory exists
- Check file permissions
- Delete `backend/database/result_management.db` to reset database

### Module Not Found Errors
- Make sure you ran `npm run install:all`
- Or install manually in each directory

## Next Steps

- Change default admin password
- Create your subjects, terms, teachers, and students
- Start uploading marks!

For detailed documentation, see README.md

