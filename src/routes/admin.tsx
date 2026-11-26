import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Users, GraduationCap, Clock, Radio, AlertTriangle, Search, Check, Ban, Trash2 } from "lucide-react";
import { AppHeader, IdChip, Kpi, Section } from "@/components/selftest/AppHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { users as seed, violations, type Status } from "@/lib/mock-data";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [
    { title: "Admin Dashboard — SelfTest" },
    { name: "description", content: "Platform governance: approve, suspend or remove teachers and students." },
    { property: "og:title", content: "Admin Dashboard — SelfTest" },
    { property: "og:description", content: "Platform KPIs, user management and integrity alerts." },
  ] }),
  component: Admin,
});

const statusBadge = { active: "success", pending: "warning", suspended: "danger" } as const;

function Admin() {
  const [list, setList] = useState(seed);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const rows = useMemo(() => list.filter((u) =>
    (role === "all" || u.role === role) && (status === "all" || u.status === status) &&
    (u.name + u.id).toLowerCase().includes(q.toLowerCase())), [list, q, role, status]);
  const set = (id: string, s: Status) => { setList((l) => l.map((u) => u.id === id ? { ...u, status: s } : u)); toast.success(`${id} is now ${s}`); };

  return (
    <div className="min-h-screen">
      <AppHeader right={<Badge variant="soft">Platform Admin</Badge>} />
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
        <h1 className="text-2xl font-bold">Platform overview</h1>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          <Kpi label="Total Teachers" value={list.filter((u) => u.role === "teacher").length} icon={<GraduationCap className="h-4 w-4" />} />
          <Kpi label="Active Students" value={list.filter((u) => u.role === "student" && u.status === "active").length} icon={<Users className="h-4 w-4" />} tone="success" />
          <Kpi label="Pending Verifications" value={list.filter((u) => u.status === "pending").length} icon={<Clock className="h-4 w-4" />} tone="warning" />
          <Kpi label="Live Exams" value={2} icon={<Radio className="h-4 w-4" />} />
          <Kpi label="Integrity Alerts" value={violations.length} icon={<AlertTriangle className="h-4 w-4" />} tone="danger" />
        </div>
        <Section title="User management" desc="Search, filter and moderate every account.">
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
            <TableHeader><TableRow><TableHead>ID</TableHead><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead>Joined</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((u) => (
                <TableRow key={u.id}>
                  <TableCell><IdChip id={u.id} /></TableCell>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell className="capitalize">{u.role}</TableCell>
                  <TableCell><Badge variant={statusBadge[u.status]} className="capitalize">{u.status}</Badge></TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{u.joined}</TableCell>
                  <TableCell className="space-x-1 text-right">
                    <Button size="sm" variant="ghost" aria-label="Approve" onClick={() => set(u.id, "active")}><Check className="h-4 w-4 text-success" /></Button>
                    <Button size="sm" variant="ghost" aria-label="Suspend" onClick={() => set(u.id, "suspended")}><Ban className="h-4 w-4 text-warning-foreground" /></Button>
                    <Button size="sm" variant="ghost" aria-label="Delete" onClick={() => { setList((l) => l.filter((x) => x.id !== u.id)); toast(`${u.id} deleted`); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No users match these filters.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </Section>
      </main>
    </div>
  );
}
