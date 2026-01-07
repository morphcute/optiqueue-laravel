// src/components/users/import-student-list-client.tsx
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Download,
  Upload,
  Trash2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import * as XLSX from "xlsx";

interface Student {
  id: number;
  fullName: string;
  birthday: Date;
  aid: string;
  status: string;
  createdAt: Date;
}

interface ImportStudentListClientProps {
  students?: Student[]; // make optional
}

const PAGE_SIZE = 10;

export default function ImportStudentListClient({
  students = [], // safe default
}: ImportStudentListClientProps) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [showImportConfirm, setShowImportConfirm] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const totalPages = Math.max(1, Math.ceil(students.length / PAGE_SIZE));

  const pagedStudents = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return students.slice(start, start + PAGE_SIZE);
  }, [students, page]);

  // ===== Import flow =====
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingFile(file);
    setShowImportConfirm(true);
  };

  const handleConfirmUpload = async () => {
    if (!pendingFile) return;
    setShowImportConfirm(false);
    await uploadFile(pendingFile);
    setPendingFile(null);
  };

  const handleCancelUpload = () => {
    setShowImportConfirm(false);
    setPendingFile(null);
    const input = document.getElementById(
      "file-upload",
    ) as HTMLInputElement | null;
    if (input) input.value = "";
  };

  const uploadFile = async (file: File) => {
    setUploading(true);
    setError(null);
    setSuccess(null);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      const formattedData = jsonData.map((row: any, index) => {
        if (!row.fullName || !row.birthday || !row.aid) {
          throw new Error(
            `Row ${index + 2} is missing required fields (fullName, birthday, aid)`,
          );
        }

        let birthdayDate: Date;

        if (typeof row.birthday === "number") {
          // Excel serial -> JS Date
          birthdayDate = new Date((row.birthday - 25569) * 86400000); // [web:189]
        } else {
          birthdayDate = new Date(String(row.birthday));
        }

        if (isNaN(birthdayDate.getTime())) {
          throw new Error(
            `Row ${index + 2} has invalid birthday value: ${row.birthday}`,
          );
        }

        const birthday = birthdayDate.toISOString().split("T")[0];

        return {
          fullName: String(row.fullName).trim(),
          birthday, // "YYYY-MM-DD"
          aid: String(row.aid).trim(),
          status: row.status || "active",
        };
      });

      const res = await fetch("/api/student/student-list/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ students: formattedData }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to import students");
      }

      const result = await res.json();
      setSuccess(`Successfully imported ${result.imported} students!`);
      setPage(1);
      router.refresh();
    } catch (err: any) {
      console.error("Import error:", err);
      setError(err.message || "Failed to import file");
    } finally {
      setUploading(false);
      const input = document.getElementById(
        "file-upload",
      ) as HTMLInputElement | null;
      if (input) input.value = "";
    }
  };

  // ===== Clear-all flow =====
  const handleOpenClearDialog = () => {
    if (students.length === 0 || uploading) return;
    setShowClearConfirm(true);
  };

  const handleConfirmClearAll = async () => {
    setShowClearConfirm(false);
    setUploading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/student/student-list/clear", {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("Failed to clear student list");
      }

      setSuccess("Student list cleared successfully");
      setPage(1);
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Failed to clear student list");
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadTemplate = () => {
    const template = [
      {
        fullName: "Juan Dela Cruz",
        birthday: "2000-01-15",
        aid: "A20-0001",
        status: "active",
      },
      {
        fullName: "Maria Santos",
        birthday: "1999-05-20",
        aid: "A20-0002",
        status: "active",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(template);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Students");
    XLSX.writeFile(workbook, "student_list_template.xlsx");
  };

  const handleDownloadCurrent = () => {
    if (students.length === 0) {
      alert("No students to export");
      return;
    }

    const exportData = students.map((s) => ({
      fullName: s.fullName,
      birthday: new Date(s.birthday).toISOString().split("T")[0],
      aid: s.aid,
      status: s.status,
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Students");
    XLSX.writeFile(
      workbook,
      `student_list_${new Date().toISOString().split("T")[0]}.xlsx`,
    );
  };

  return (
    <>
      <div className="space-y-6">
        {/* Messages */}
        {error && (
          <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          </div>
        )}

        {success && (
          <div className="p-4 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
            <p className="text-sm text-green-600 dark:text-green-400">
              {success}
            </p>
          </div>
        )}

        {/* Import Card */}
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Import Student List</CardTitle>
            <CardDescription>
              Upload an Excel file (.xlsx) containing student information
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">Required Columns:</h3>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>
                    •{" "}
                    <code className="bg-muted px-1 py-0.5 rounded">
                      fullName
                    </code>{" "}
                    - Student&apos;s full name
                  </li>
                  <li>
                    •{" "}
                    <code className="bg-muted px-1 py-0.5 rounded">
                      birthday
                    </code>{" "}
                    - Date (YYYY-MM-DD)
                  </li>
                  <li>
                    •{" "}
                    <code className="bg-muted px-1 py-0.5 rounded">aid</code> -
                    Student ID
                  </li>
                  <li>
                    •{" "}
                    <code className="bg-muted px-1 py-0.5 rounded">
                      status
                    </code>{" "}
                    - active/inactive (optional)
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-semibold">Actions:</h3>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Button
                    variant="outline"
                    onClick={handleDownloadTemplate}
                    className="justify-start w-full sm:w-auto"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download Template
                  </Button>

                  <div className="w-full sm:w-auto">
                    <label htmlFor="file-upload" className="w-full">
                      <Button
                        variant="default"
                        disabled={uploading}
                        className="w-full justify-start"
                        asChild
                      >
                        <span>
                          <Upload className="w-4 h-4 mr-2" />
                          {uploading ? "Uploading..." : "Upload Excel File"}
                        </span>
                      </Button>
                    </label>
                    <input
                      id="file-upload"
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={handleFileSelect}
                      className="hidden"
                      disabled={uploading}
                    />
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Current List Card */}
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Current Student List</CardTitle>
            <CardDescription>
              {students.length} students in the database
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                variant="outline"
                onClick={handleDownloadCurrent}
                disabled={students.length === 0}
                className="w-full sm:w-auto"
              >
                <Download className="w-4 h-4 mr-2" />
                Export Current List
              </Button>

              <Button
                variant="destructive"
                onClick={handleOpenClearDialog}
                disabled={students.length === 0 || uploading}
                className="w-full sm:w-auto"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Clear All Students
              </Button>
            </div>

            {students.length > 0 && (
              <div className="border rounded-lg overflow-hidden">
                <div className="overflow-x-auto max-h-[60vh]">
                  <table className="w-full text-sm min-w-[480px]">
                    <thead className="bg-muted">
                      <tr>
                        <th className="px-4 py-2 text-left font-medium">
                          Full Name
                        </th>
                        <th className="px-4 py-2 text-left font-medium">
                          Birthday
                        </th>
                        <th className="px-4 py-2 text-left font-medium">AID</th>
                        <th className="px-4 py-2 text-left font-medium">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedStudents.map((student) => (
                        <tr key={student.id} className="border-t">
                          <td className="px-4 py-2 break-words max-w-[160px]">
                            {student.fullName}
                          </td>
                          <td className="px-4 py-2 text-xs">
                            {new Date(
                              student.birthday,
                            ).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-2">
                            <span className="inline-flex rounded-full bg-blue-500/10 px-2 py-0.5 text-xs font-mono font-medium text-blue-400">
                              {student.aid}
                            </span>
                          </td>
                          <td className="px-4 py-2">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                                student.status === "active"
                                  ? "bg-green-500/10 text-green-500"
                                  : "bg-gray-500/10 text-gray-500"
                              }`}
                            >
                              {student.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col gap-2 items-start justify-between bg-muted px-4 py-2 text-xs text-muted-foreground sm:flex-row sm:items-center">
                  <span>
                    Page {page} of {totalPages} • Showing{" "}
                    {pagedStudents.length} of {students.length} students
                  </span>
                  <div className="flex items-center gap-1 self-end sm:self-auto">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-7 w-7"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-7 w-7"
                      disabled={page >= totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Import confirm dialog */}
      <AlertDialog
        open={showImportConfirm}
        onOpenChange={setShowImportConfirm}
      >
        <AlertDialogContent className="max-w-sm w-[90vw]">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Student List Import</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to import{" "}
              <span className="font-medium break-all">
                {pendingFile?.name}
              </span>
              ? This will create or update multiple student records.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:gap-0">
            <AlertDialogCancel onClick={handleCancelUpload}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmUpload}
              disabled={uploading}
            >
              {uploading ? "Importing..." : "Yes, import"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Clear-all confirm dialog */}
      <AlertDialog open={showClearConfirm} onOpenChange={setShowClearConfirm}>
        <AlertDialogContent className="max-w-sm w-[90vw]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete all students?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete ALL students from the list? This
              action is permanent and cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:gap-0">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleConfirmClearAll}
              disabled={uploading}
            >
              {uploading ? "Deleting..." : "Yes, delete all"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
