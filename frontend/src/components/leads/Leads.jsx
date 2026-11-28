import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { addLeadNote, getLeads, updateLeadStatus } from "@/api/leads";
import { getMe } from "@/api/auth/auth";

const LEAD_STATUSES = ["new", "contacted", "converted", "lost"];

const formatDate = (value) => {
  if (!value) return "";
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDay = (value) => {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const labelize = (value) => {
  if (!value) return "—";
  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const statusClass = (status) => {
  switch (status) {
    case "contacted":
      return "bg-sky-50 text-sky-800 ring-sky-200";
    case "converted":
      return "bg-emerald-50 text-emerald-800 ring-emerald-200";
    case "lost":
      return "bg-red-50 text-red-800 ring-red-200";
    case "new":
    default:
      return "bg-amber-50 text-amber-900 ring-amber-200";
  }
};

const emptyNoteForm = {
  text: "",
  followUpRequired: false,
  followUpDate: "",
};

const Leads = () => {
  const navigate = useNavigate();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [noteForms, setNoteForms] = useState({});
  const [savingNoteId, setSavingNoteId] = useState("");

  const loadLeads = async () => {
    setLoading(true);
    setError("");

    try {
      const me = await getMe();
      const role = me.user?.role;

      if (role !== "admin" && role !== "sales_executive") {
        toast.add({
          type: "error",
          title: "Access denied",
          description: "Only sales and admin can view leads.",
        });
        navigate("/");
        return;
      }

      const data = await getLeads();
      setLeads(data.leads || []);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/login");
        return;
      }

      setError(err.response?.data?.message || "Failed to load leads");
      setLeads([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeads();
  }, []);

  const handleStatusChange = async (leadId, status) => {
    setUpdatingId(leadId);

    try {
      const data = await updateLeadStatus(leadId, status);
      setLeads((prev) =>
        prev.map((lead) => (lead._id === leadId ? data.lead : lead))
      );
      toast.add({
        type: "success",
        title: "Status updated",
        description: `Lead marked as ${labelize(status)}.`,
      });
    } catch (err) {
      toast.add({
        type: "error",
        title: "Could not update status",
        description: err.response?.data?.message || "Please try again.",
      });
    } finally {
      setUpdatingId("");
    }
  };

  const updateNoteForm = (leadId, patch) => {
    setNoteForms((prev) => ({
      ...prev,
      [leadId]: {
        ...(prev[leadId] || emptyNoteForm),
        ...patch,
      },
    }));
  };

  const handleAddNote = async (leadId) => {
    const form = noteForms[leadId] || emptyNoteForm;

    if (!form.text.trim()) {
      toast.add({
        type: "warning",
        title: "Note required",
        description: "Write a note before saving.",
      });
      return;
    }

    if (form.followUpRequired && !form.followUpDate) {
      toast.add({
        type: "warning",
        title: "Follow-up date required",
        description: "Pick a follow-up date or turn off follow-up.",
      });
      return;
    }

    setSavingNoteId(leadId);

    try {
      const data = await addLeadNote(leadId, {
        text: form.text.trim(),
        followUpRequired: Boolean(form.followUpRequired),
        followUpDate: form.followUpRequired ? form.followUpDate : null,
      });

      setLeads((prev) =>
        prev.map((lead) => (lead._id === leadId ? data.lead : lead))
      );
      setNoteForms((prev) => ({ ...prev, [leadId]: { ...emptyNoteForm } }));

      toast.add({
        type: "success",
        title: "Note saved",
        description: "Note added with today’s date.",
      });
    } catch (err) {
      toast.add({
        type: "error",
        title: "Could not save note",
        description: err.response?.data?.message || "Please try again.",
      });
    } finally {
      setSavingNoteId("");
    }
  };

  return (
    <div className="auth-shell min-h-[calc(100dvh-4rem)] px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6">
          <h1 className="text-[24px] font-bold tracking-tight text-foreground sm:text-[28px]">
            Leads
          </h1>
          {!loading && !error && (
            <p className="mt-1 text-[14px] text-muted-foreground">
              {leads.length} {leads.length === 1 ? "enquiry" : "enquiries"}
            </p>
          )}
        </div>

        {loading && (
          <p className="text-[15px] text-muted-foreground">Loading leads...</p>
        )}

        {!loading && error && (
          <div className="rounded-2xl bg-card p-6 ring-1 ring-border/70">
            <p className="text-[15px] font-medium text-destructive">{error}</p>
            <Button
              type="button"
              variant="outline"
              onClick={loadLeads}
              className="mt-4 h-10 rounded-xl px-4 text-[14px] font-semibold"
            >
              Try again
            </Button>
          </div>
        )}

        {!loading && !error && leads.length === 0 && (
          <div className="rounded-2xl bg-card px-6 py-12 text-center ring-1 ring-border/70">
            <p className="text-[16px] font-semibold text-foreground">
              No leads yet
            </p>
            <p className="mt-2 text-[14px] text-muted-foreground">
              Bulk enquiries from customers will appear here.
            </p>
          </div>
        )}

        {!loading && !error && leads.length > 0 && (
          <ul className="space-y-3">
            {leads.map((lead) => {
              const form = noteForms[lead._id] || emptyNoteForm;
              const notes = [...(lead.notes || [])].reverse();

              return (
                <li
                  key={lead._id}
                  className="rounded-2xl bg-card p-4 ring-1 ring-border/70 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[16px] font-semibold text-foreground">
                        {lead.name}
                      </p>
                      <p className="mt-1 text-[13px] text-muted-foreground">
                        {lead.email}
                        {lead.phone ? ` · ${lead.phone}` : ""}
                      </p>
                      <p className="mt-2 text-[13px] text-muted-foreground">
                        {formatDate(lead.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-semibold ring-1 ${statusClass(lead.status)}`}
                      >
                        {labelize(lead.status)}
                      </span>
                      <select
                        value={lead.status || "new"}
                        disabled={updatingId === lead._id}
                        onChange={(e) =>
                          handleStatusChange(lead._id, e.target.value)
                        }
                        className="h-9 rounded-xl border border-border bg-background px-2.5 text-[13px] font-semibold text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
                      >
                        {LEAD_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {labelize(status)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {lead.items?.length > 0 && (
                    <ul className="mt-4 space-y-1.5 border-t border-border/60 pt-3">
                      {lead.items.map((item, index) => (
                        <li
                          key={`${lead._id}-${item.productId || index}`}
                          className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]"
                        >
                          <span className="font-medium text-foreground">
                            {item.productName}
                          </span>
                          <span className="text-muted-foreground">
                            Qty: {item.quantity}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {lead.message && (
                    <p className="mt-3 text-[13px] text-muted-foreground">
                      {lead.message}
                    </p>
                  )}

                  <div className="mt-4 border-t border-border/60 pt-4">
                    <p className="text-[13px] font-semibold text-foreground">
                      Notes
                    </p>

                    {notes.length === 0 && (
                      <p className="mt-2 text-[13px] text-muted-foreground">
                        No notes yet.
                      </p>
                    )}

                    {notes.length > 0 && (
                      <ul className="mt-2 space-y-2">
                        {notes.map((note) => (
                          <li
                            key={note._id}
                            className="rounded-xl bg-muted/50 px-3 py-2"
                          >
                            <p className="text-[13px] text-foreground">
                              {note.text}
                            </p>
                            <p className="mt-1 text-[12px] text-muted-foreground">
                              {formatDate(note.date)}
                              {note.createdBy?.name
                                ? ` · ${note.createdBy.name}`
                                : ""}
                              {note.followUpRequired
                                ? ` · Follow-up: ${formatDay(note.followUpDate)}`
                                : ""}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-3 space-y-3">
                      <div className="space-y-2">
                        <Label className="text-[13px] font-semibold">
                          Add note
                        </Label>
                        <textarea
                          rows={3}
                          value={form.text}
                          onChange={(e) =>
                            updateNoteForm(lead._id, { text: e.target.value })
                          }
                          placeholder="Write a note about this enquiry"
                          className="w-full rounded-xl border border-input bg-transparent px-3.5 py-2.5 text-[14px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                        />
                      </div>

                      <label className="flex items-center gap-2 text-[13px] font-medium text-foreground">
                        <input
                          type="checkbox"
                          checked={form.followUpRequired}
                          onChange={(e) =>
                            updateNoteForm(lead._id, {
                              followUpRequired: e.target.checked,
                              followUpDate: e.target.checked
                                ? form.followUpDate
                                : "",
                            })
                          }
                          className="size-4 accent-primary"
                        />
                        Follow-up required
                      </label>

                      {form.followUpRequired && (
                        <div className="space-y-2">
                          <Label className="text-[13px] font-semibold">
                            Follow-up date
                          </Label>
                          <Input
                            type="date"
                            value={form.followUpDate}
                            onChange={(e) =>
                              updateNoteForm(lead._id, {
                                followUpDate: e.target.value,
                              })
                            }
                            className="h-10 rounded-xl px-3.5 text-[14px]"
                          />
                        </div>
                      )}

                      <Button
                        type="button"
                        disabled={savingNoteId === lead._id}
                        onClick={() => handleAddNote(lead._id)}
                        className="h-10 rounded-xl px-4 text-[14px] font-semibold"
                      >
                        {savingNoteId === lead._id ? "Saving..." : "Save note"}
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default Leads;
