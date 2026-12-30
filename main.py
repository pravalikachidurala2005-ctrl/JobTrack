from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from database import get_connection, create_table

app = FastAPI(title="JobTrack API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

create_table()


class JobApplication(BaseModel):
    company: str
    role: str
    application_date: str
    status: str
    notes: str = ""


@app.get("/")
def home():
    return {"message": "Welcome to JobTrack API"}


@app.post("/applications")
def add_application(job: JobApplication):
    conn = get_connection()
    cursor = conn.execute(
        """INSERT INTO applications
        (company, role, application_date, status, notes)
        VALUES (?, ?, ?, ?, ?)""",
        (job.company, job.role, job.application_date,
         job.status, job.notes)
    )
    conn.commit()
    job_id = cursor.lastrowid
    conn.close()

    return {"message": "Application added successfully", "id": job_id}


@app.get("/applications")
def get_applications():
    conn = get_connection()
    rows = conn.execute(
        "SELECT * FROM applications ORDER BY id DESC"
    ).fetchall()
    conn.close()

    return [dict(row) for row in rows]


@app.put("/applications/{job_id}")
def update_application(job_id: int, job: JobApplication):
    conn = get_connection()
    cursor = conn.execute(
        """UPDATE applications
        SET company=?, role=?, application_date=?, status=?, notes=?
        WHERE id=?""",
        (job.company, job.role, job.application_date,
         job.status, job.notes, job_id)
    )
    conn.commit()
    conn.close()

    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Application not found")

    return {"message": "Application updated successfully"}


@app.delete("/applications/{job_id}")
def delete_application(job_id: int):
    conn = get_connection()
    cursor = conn.execute(
        "DELETE FROM applications WHERE id=?", (job_id,)
    )
    conn.commit()
    conn.close()

    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Application not found")

    return {"message": "Application deleted successfully"}


@app.get("/stats")
def get_stats():
    conn = get_connection()

    total = conn.execute(
        "SELECT COUNT(*) FROM applications"
    ).fetchone()[0]

    statuses = conn.execute(
        "SELECT status, COUNT(*) AS count FROM applications GROUP BY status"
    ).fetchall()

    conn.close()

    return {
        "total_applications": total,
        "status_counts": {row["status"]: row["count"] for row in statuses}
    }
