import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import BulkEnquiry from "@/components/BulkEnquiry";
import { getMyLeads } from "@/api/leads";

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

const BulkEnquiryPage = () => {
  const navigate = useNavigate();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const loadLeads = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getMyLeads();
      setLeads(data.leads || []);
    } catch (err) {
      if (err.response?.status === 401) {
        toast.add({
          type: "error",
          title: "Sign in required",
          description: "Please log in to view your enquiries.",
        });
        navigate("/login");
        return;
      }

      setError(err.response?.data?.message || "Failed to load enquiries");
      setLeads([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeads();
  }, []);

  const handleFormClose = () => {
    setFormOpen(false);
    loadLeads();
  };

  return (
    <div className="auth-shell min-h-[calc(100dvh-4rem)] px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[24px] font-bold tracking-tight text-foreground sm:text-[28px]">
              Bulk Enquiry
            </h1>
            {!loading && !error && (
              <p className="mt-1 text-[14px] text-muted-foreground">
                {leads.length}{" "}
                {leads.length === 1 ? "enquiry" : "enquiries"}
              </p>
            )}
          </div>

          <Button
            type="button"
            onClick={() => setFormOpen(true)}
            className="h-10 rounded-xl px-4 text-[14px] font-semibold"
          >
            Add enquiry
          </Button>
        </div>

        {loading && (
          <p className="text-[15px] text-muted-foreground">
            Loading enquiries...
          </p>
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
              No enquiries yet
            </p>
            <p className="mt-2 text-[14px] text-muted-foreground">
              Tap Add enquiry to submit a bulk order request.
            </p>
          </div>
        )}

        {!loading && !error && leads.length > 0 && (
          <ul className="space-y-3">
            {leads.map((lead) => (
              <li
                key={lead._id}
                className="rounded-2xl bg-card p-4 ring-1 ring-border/70 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[13px] text-muted-foreground">
                      {formatDate(lead.createdAt)}
                    </p>
                    {lead.message && (
                      <p className="mt-2 text-[14px] text-foreground">
                        {lead.message}
                      </p>
                    )}
                  </div>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-semibold ring-1 ${statusClass(lead.status)}`}
                  >
                    {labelize(lead.status)}
                  </span>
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
              </li>
            ))}
          </ul>
        )}
      </div>

      <BulkEnquiry open={formOpen} onClose={handleFormClose} />
    </div>
  );
};

export default BulkEnquiryPage;
