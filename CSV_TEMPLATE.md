# CSV Import Template

## Marks Import Template

When importing marks via CSV, use the following format:

### Required Columns

- **roll_no** (or Roll No, Roll Number) - Student's roll number
- **marks** (or marks_obtained, Marks Obtained) - Marks obtained by student

### Optional Columns

- **out_of** (or Out Of) - Maximum marks (defaults to subject max marks if not provided)
- **remark** (or remarks) - Any remarks about the marks

### Example CSV

```csv
roll_no,marks,out_of,remark
STU001,85,100,Good performance
STU002,92,100,Excellent
STU003,78,100,
STU004,88,100,Well done
STU005,95,100,Outstanding
```

### Alternative Column Names

The system accepts various column name formats:

- `roll_no`, `Roll No`, `Roll Number`, `rollNo`
- `marks`, `marks_obtained`, `Marks Obtained`, `Marks`
- `out_of`, `Out Of`, `outOf`, `max_marks`
- `remark`, `remarks`, `Remark`, `Remarks`

### Notes

1. The CSV file should have a header row
2. Roll numbers must match existing student roll numbers in the system
3. Marks should be numeric values
4. Empty cells are allowed for optional columns
5. The system will update existing marks if a mark already exists for the student, subject, and term combination

### Sample CSV File

Save this as `marks_template.csv`:

```csv
roll_no,marks,out_of,remark
001,85,100,Good
002,92,100,Excellent
003,78,100,
004,88,100,Well done
005,95,100,Outstanding
```

