import { createFileRoute } from "@tanstack/react-router";
import { AuthGate } from "@/components/selftest/AuthGate";
import { useEffect, useMemo, useState } from "react";
import { Users, GraduationCap, Clock, Radio, AlertTriangle, Search, Check, Ban, Trash2, Eye } from "lucide-react";
import { AnnouncementBoard, StorageManager, useDoubtExpiry } from "@/components/selftest/Community";
import { AppHeader, IdChip, Kpi, Section } from "@/components/selftest/AppHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { violations, exams, type Status } from "@/lib/mock-data";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

// The generated Supabase Database type has not yet been populated with app tables.
const db = supabase as any;

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [
    { title: "Admin Dashboard — SelfTest" },
    { name: "description", content: "Platform governance: approve, suspend or remove teachers and students." },
    { property: "og:title", content: "Admin Dashboard — SelfTest" },
    { property: "og:description", content: "Platform KPIs, user management and integrity alerts." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <AuthGate role="admin"><Admin /></AuthGate>,
});

const statusBadge = { active: "success", pending: "warning", suspended: "danger" } as const;

type TeacherRequest = { id: string; auth_user_id: string | null; full_name: string; email: string; subject: string | null; status: string; created_at: string };
type AdminUser = { id: string; name: string; role: "teacher" | "student"; status: Status; joined: string; email: string; subject?: string; phone_number?: string; class_name?: string; section?: string };

function Admin() {
  const [teacherRequests, setTeacherRequests] = useState<TeacherRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestBusy, setRequestBusy] = useState<string | null>(null);
  const loadTeacherRequests = async () => {
    setRequestsLoading(true);
    const [{ data: teacherData, error: teacherError }, { data: studentData, error: studentError }] = await Promise.all([
      db.from("teacher_requests")
        .select("id, auth_user_id, full_name, email, subject, status, created_at")
        .order("created_at", { ascending: true }),
      db.rpc("admin_list_students"),
    ]);

    if (teacherError) toast.error("Could not load teacher accounts: " + teacherError.message);
    if (studentError) toast.error("Could not load student accounts. Apply the admin student-list migration in Supabase: " + studentError.message);

    const teacherRequests = (teacherData ?? []) as TeacherRequest[];
    setTeacherRequests(teacherRequests.filter((request) => request.status === "pending"));
    const teacherUsers: AdminUser[] = teacherRequests.map((request) => ({
      id: request.auth_user_id || request.id,
      name: request.full_name,
      email: request.email,
      subject: request.subject || "—",
      role: "teacher",
      status: request.status === "approved" ? "active" : request.status === "rejected" ? "suspended" : "pending",
      joined: new Date(request.created_at).toLocaleDateString(),
    }));

    const studentUsers: AdminUser[] = (studentData ?? []).map((student: {
      student_id: string; full_name: string | null; email: string | null;
      phone_number: number | string | null; class_name: string | null; section: string | null;
      status: string; joined_at: string | null;
    }) => ({
      id: student.student_id,
      name: student.full_name || "Student",
      email: student.email || "—",
      role: "student",
      status: student.status === "pending" ? "pending" : student.status === "rejected" ? "suspended" : "active",
      phone_number: student.phone_number == null ? "—" : String(student.phone_number),
      class_name: student.class_name || "—",
      section: student.section || "—",
      joined: student.joined_at ? new Date(student.joined_at).toLocaleDateString() : "—",
    }));

    setList([...teacherUsers, ...studentUsers]);
    setRequestsLoading(false);
  };
  useEffect(() => { void loadTeacherRequests(); }, []);
  const reviewTeacherRequest = async (id: string, approve: boolean) => {
    setRequestBusy(id);
    const { error } = await db.rpc("review_teacher_request", {
      request_id: id,
      approve,
    });
    if (error) toast.error("Could not update request: " + error.message);
    else {
      toast.success(approve ? "Teacher approved. They can now sign in." : "Teacher request rejected.");
      await loadTeacherRequests();
    }
    setRequestBusy(null);
  };

  const [list, setList] = useState<AdminUser[]>([]);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [person, setPerson] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  useDoubtExpiry();
  const [kpi, setKpi] = useState<null | "teachers" | "students" | "pending" | "live" | "alerts">(null);
  const rows = useMemo(() => list.filter((u) =>
    (role === "all" || u.role === role) && (status === "all" || u.status === status) &&
    (u.name + u.id + u.email).toLowerCase().includes(q.toLowerCase())), [list, q, role, status]);
  const set = (id: string, s: Status) => { setList((l) => l.map((u) => u.id === id ? { ...u, status: s } : u)); toast.success(`${id} is now ${s}`); };
  const permanentlyDeleteAccount = async () => {
    if (!deleteTarget || deleteConfirmation !== "DELETE") return;
    setDeleteBusy(true);
    try {
      const { data, error } = await db.functions.invoke("admin-delete-account", {
        body: { userId: deleteTarget.id, confirmation: "DELETE" },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Account deletion failed.");
      setList((current) => current.filter((user) => user.id !== deleteTarget.id));
      setTeacherRequests((current) => current.filter((request) => request.auth_user_id !== deleteTarget.id));
      toast.success(`${deleteTarget.role === "student" ? "Student" : "Teacher"} account permanently deleted.`);
      setDeleteTarget(null);
      setDeleteConfirmation("");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not delete account.";
      toast.error(message);
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="min-h-screen">
      <AppHeader right={<Badge variant="soft">Platform Admin</Badge>} />
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
        <h1 className="text-2xl font-bold">Platform overview</h1>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          <Kpi label="Total Teachers" onClick={() => setKpi("teachers")} value={list.filter((u) => u.role === "teacher").length} icon={<GraduationCap className="h-4 w-4" />} />
          <Kpi label="Active Students" onClick={() => setKpi("students")} value={list.filter((u) => u.role === "student" && u.status === "active").length} icon={<Users className="h-4 w-4" />} tone="success" />
          <Kpi label="Pending Verifications" onClick={() => setKpi("pending")} value={list.filter((u) => u.status === "pending").length} icon={<Clock className="h-4 w-4" />} tone="warning" />
          <Kpi label="Live Exams" onClick={() => setKpi("live")} value={exams.filter((e) => e.camera).length} icon={<Radio className="h-4 w-4" />} />
          <Kpi label="Integrity Alerts" onClick={() => setKpi("alerts")} value={violations.length} icon={<AlertTriangle className="h-4 w-4" />} tone="danger" />
        </div>
        <p className="-mt-3 text-sm text-muted-foreground">Tap any card to see what it means and who is in it.</p>
        <KpiDialog kind={kpi} list={list} onClose={() => setKpi(null)} onApprove={(id) => set(id, "active")} />
        <Section title="User management" desc="Live teacher and student accounts from Supabase.">
          <div className="mb-4 flex flex-wrap gap-2">
            <div className="relative min-w-56 flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search name or ID…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Select value={role} onValueChange={setRole}><SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">All roles</SelectItem><SelectItem value="teacher">Teachers</SelectItem><SelectItem value="student">Students</SelectItem></SelectContent></Select>
            <Select value={status} onValueChange={setStatus}><SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">All statuses</SelectItem><SelectItem value="active">Active</SelectItem><SelectItem value="pending">Pending</SelectItem><SelectItem value="suspended">Suspended</SelectItem></SelectContent></Select>
          </div>
          <Table>
            <TableHeader><TableRow><TableHead>ID</TableHead><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Subject</TableHead><TableHead>Phone number</TableHead><TableHead>Class</TableHead><TableHead>Section</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead>Joined</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((u) => (
                <TableRow key={u.id}>
                  <TableCell><IdChip id={u.id} /></TableCell>
                  <TableCell className="font-medium"><button className="underline-offset-2 hover:underline" onClick={() => setPerson(u.id)}>{u.name}</button></TableCell>
                  <TableCell className="text-sm">{u.email}</TableCell>
                  <TableCell className="text-sm">{u.role === "teacher" ? u.subject || "—" : "—"}</TableCell>
                  <TableCell className="text-sm">{u.role === "student" ? u.phone_number || "—" : "—"}</TableCell>
                  <TableCell className="text-sm">{u.role === "student" ? u.class_name || "—" : "—"}</TableCell>
                  <TableCell className="text-sm">{u.role === "student" ? u.section || "—" : "—"}</TableCell>
                  <TableCell className="capitalize">{u.role}</TableCell>
                  <TableCell><Badge variant={statusBadge[u.status]} className="capitalize">{u.status}</Badge></TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{u.joined}</TableCell>
                  <TableCell className="space-x-1 text-right">
                    <Button size="sm" variant="ghost" aria-label="View details" onClick={() => setPerson(u.id)}><Eye className="h-4 w-4" /></Button>
                    {u.role === "teacher" && <>
                      <Button size="sm" variant="ghost" aria-label="Approve" onClick={() => set(u.id, "active")}><Check className="h-4 w-4 text-success" /></Button>
                      <Button size="sm" variant="ghost" aria-label="Suspend" onClick={() => set(u.id, "suspended")}><Ban className="h-4 w-4 text-warning-foreground" /></Button>
                    </>}
                    <Button size="sm" variant="ghost" aria-label={`Delete ${u.role} permanently`} title="Delete permanently" onClick={() => { setDeleteConfirmation(""); setDeleteTarget(u); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && <TableRow><TableCell colSpan={11} className="py-8 text-center text-muted-foreground">No users match these filters.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </Section>
        <Section title="Teacher account requests" desc="New teacher registrations waiting for your approval. Approved teachers can sign in to their dashboard.">
          {requestsLoading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading teacher requests...</p>
          ) : teacherRequests.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No pending teacher requests.</p>
          ) : (
            <div className="space-y-3">
              {teacherRequests.map((request) => (
                <div key={request.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{request.full_name}</p>
                    <p className="text-sm text-muted-foreground">{request.email}</p>
                    <p className="text-xs text-muted-foreground">{request.subject || "Subject not provided"} · Requested {new Date(request.created_at).toLocaleString()}</p>
                  </div>
                  <Button size="sm" variant="success" disabled={requestBusy === request.id} onClick={() => void reviewTeacherRequest(request.id, true)}>
                    <Check className="h-4 w-4" /> Approve
                  </Button>
                  <Button size="sm" variant="outline" disabled={requestBusy === request.id} onClick={() => void reviewTeacherRequest(request.id, false)}>
                    <Ban className="h-4 w-4" /> Reject
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Section>
        <StorageManager />
        <AnnouncementBoard me={{ id: "ADMIN", name: "Platform Admin", role: "admin" }} canPost desc="Your posts notify every teacher. Teachers can comment." />
      </main>
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open && !deleteBusy) { setDeleteTarget(null); setDeleteConfirmation(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">Permanently delete account?</DialogTitle>
            <DialogDescription>
              This requests deletion of the selected Supabase Auth account. Database foreign-key restrictions may block deletion to protect related institute records.
            </DialogDescription>
          </DialogHeader>
          {deleteTarget && (
            <div className="space-y-3 text-sm">
              <div className="rounded-lg border p-3">
                <p className="font-semibold">{deleteTarget.name}</p>
                <p className="break-all text-muted-foreground">{deleteTarget.email}</p>
                <p className="capitalize text-muted-foreground">{deleteTarget.role}</p>
                <p className="font-mono text-xs text-muted-foreground">{deleteTarget.id}</p>
              </div>
              <p className="text-destructive">This action cannot be undone. Shared academic records are not intentionally removed by this button.</p>
              <label htmlFor="admin-delete-confirmation" className="block font-medium">Type DELETE to confirm</label>
              <Input id="admin-delete-confirmation" autoComplete="off" value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} placeholder="DELETE" />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={deleteBusy} onClick={() => { setDeleteTarget(null); setDeleteConfirmation(""); }}>Cancel</Button>
            <Button variant="destructive" disabled={deleteBusy || deleteConfirmation !== "DELETE"} onClick={() => void permanentlyDeleteAccount()}>
              <Trash2 className="h-4 w-4" /> {deleteBusy ? "Deleting..." : "Confirm permanent deletion"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!person} onOpenChange={(open) => !open && setPerson(null)}>
        <DialogContent>
          {(() => {
            const selected = list.find((u) => u.id === person);
            if (!selected) return null;
            return <>
              <DialogHeader>
                <DialogTitle>{selected.name}</DialogTitle>
                <DialogDescription>{selected.id}</DialogDescription>
              </DialogHeader>
              <dl className="grid grid-cols-[110px_1fr] gap-y-3 text-sm">
                <dt className="text-muted-foreground">Role</dt><dd className="capitalize">{selected.role}</dd>
                <dt className="text-muted-foreground">Email</dt><dd className="break-all">{selected.email}</dd>
                {selected.role === "student" ? <>
                  <dt className="text-muted-foreground">Phone number</dt><dd>{selected.phone_number || "—"}</dd>
                  <dt className="text-muted-foreground">Class</dt><dd>{selected.class_name || "—"}</dd>
                  <dt className="text-muted-foreground">Section</dt><dd>{selected.section || "—"}</dd>
                </> : <>
                  <dt className="text-muted-foreground">Subject</dt><dd>{selected.subject || "—"}</dd>
                </>}
                <dt className="text-muted-foreground">Status</dt><dd className="capitalize">{selected.status}</dd>
                <dt className="text-muted-foreground">Joined</dt><dd>{selected.joined}</dd>
              </dl>
            </>;
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}

const kpiInfo = {
  teachers: { title: "Total Teachers", desc: "Every teacher account on SelfTest. Each teacher gets a TCH ID that students use to join their classroom." },
  students: { title: "Active Students", desc: "Students who are approved and can currently see notes and take exams." },
  pending: { title: "Pending Verifications", desc: "New teachers and students waiting for approval. Approve them here so they can start using SelfTest." },
  live: { title: "Live / Proctored Exams", desc: "Exams that run in proctored mode — student cameras are on and the teacher watches them live." },
  alerts: { title: "Integrity Alerts", desc: "Cheating signals caught during exams, like switching tabs or leaving fullscreen." },
} as const;

function KpiDialog({ kind, list, onClose, onApprove }: { kind: keyof typeof kpiInfo | null; list: AdminUser[]; onClose: () => void; onApprove: (id: string) => void }) {
  const info = kind ? kpiInfo[kind] : null;
  const people = kind === "teachers" ? list.filter((u) => u.role === "teacher")
    : kind === "students" ? list.filter((u) => u.role === "student" && u.status === "active")
    : kind === "pending" ? list.filter((u) => u.status === "pending") : [];
  return (
    <Dialog open={!!kind} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        {info && <DialogHeader><DialogTitle>{info.title}</DialogTitle><DialogDescription>{info.desc}</DialogDescription></DialogHeader>}
        <div className="max-h-80 space-y-2 overflow-y-auto">
          {people.map((u) => (
            <div key={u.id} className="flex items-center gap-3 rounded-lg border p-3 text-sm">
              <IdChip id={u.id} /><span className="flex-1 font-medium">{u.name}</span>
              {kind === "pending" ? <Button size="sm" variant="success" onClick={() => onApprove(u.id)}><Check className="h-4 w-4" />Approve</Button>
                : <Badge variant={statusBadge[u.status]} className="capitalize">{u.status}</Badge>}
            </div>
          ))}
          {kind === "live" && exams.filter((e) => e.camera).map((e) => (
            <div key={e.id} className="rounded-lg border p-3 text-sm"><div className="font-medium">{e.title}</div><div className="text-xs text-muted-foreground">{new Date(e.scheduledAt).toLocaleString()} · {e.duration} min · camera on</div></div>
          ))}
          {kind === "alerts" && violations.map((v, i) => (
            <div key={i} className="flex items-center gap-3 rounded-lg border p-3 text-sm"><IdChip id={v.student} /><div className="flex-1"><div className="font-medium">{v.type}</div><div className="text-xs text-muted-foreground">{v.exam}</div></div><span className="font-mono text-xs text-muted-foreground">{v.at}</span></div>
          ))}
          {kind && kind !== "live" && kind !== "alerts" && people.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">Nobody here right now.</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
