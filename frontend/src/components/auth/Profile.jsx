import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getMe, logout, updateProfile } from "@/api/auth/auth";
import { clearAuthToken } from "@/helpers/authToken";
import { toast } from "@/components/ui/toast";

const emptyAddress = {
  line1: "",
  line2: "",
  line3: "",
  city: "",
  state: "",
  pincode: "",
};

const formatAddress = (address) => {
  if (!address) return "No address added";

  return [
    address.line1,
    address.line2,
    address.line3,
    address.city,
    address.state,
    address.pincode,
  ]
    .filter(Boolean)
    .join(", ");
};

const toFormState = (user) => ({
  name: user?.name || "",
  phone: user?.phone || "",
  email: user?.email || "",
  address: {
    ...emptyAddress,
    ...(user?.address || {}),
  },
});

const Profile = ({ open, onClose }) => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [user, setUser] = useState(null);
  const [form, setForm] = useState(toFormState(null));
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!open) return;

    const loadUser = async () => {
      setLoading(true);
      setEditing(false);

      try {
        const data = await getMe();
        const nextUser = data.user || null;
        setUser(nextUser);
        setForm(toFormState(nextUser));
      } catch {
        setUser(null);
        toast.add({
          type: "error",
          title: "Not signed in",
          description: "Please login to view your profile.",
        });
        onClose?.();
        navigate("/login");
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [open, navigate]);

  if (!open) return null;

  const initial = (user?.email || user?.name || "?").charAt(0).toUpperCase();

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddressChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      address: { ...prev.address, [name]: value },
    }));
  };

  const handleCancelEdit = () => {
    setForm(toFormState(user));
    setEditing(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const formData = new FormData();
      formData.append("name", form.name.trim());
      formData.append("phone", form.phone.trim());
      formData.append("email", form.email.trim());
      formData.append(
        "address",
        JSON.stringify({
          line1: form.address.line1.trim(),
          line2: form.address.line2.trim(),
          line3: form.address.line3.trim() || undefined,
          city: form.address.city.trim(),
          state: form.address.state.trim(),
          pincode: form.address.pincode.trim(),
        })
      );

      const data = await updateProfile(formData);
      const nextUser = data.user || null;
      setUser(nextUser);
      setForm(toFormState(nextUser));
      setEditing(false);
      toast.add({
        type: "success",
        title: "Profile updated",
        description: "Your details were saved.",
      });
    } catch (err) {
      toast.add({
        type: "error",
        title: "Update failed",
        description: err.response?.data?.message || "Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("profileImage", file);
      const data = await updateProfile(formData);
      const nextUser = data.user || null;
      setUser(nextUser);
      setForm(toFormState(nextUser));
      toast.add({
        type: "success",
        title: "Profile updated",
        description: "Profile image saved.",
      });
    } catch (err) {
      toast.add({
        type: "error",
        title: "Upload failed",
        description: err.response?.data?.message || "Please try again.",
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);

    try {
      await logout();
      clearAuthToken();
      toast.add({
        type: "success",
        title: "Logged out",
        description: "See you again soon.",
      });
      onClose?.();
      navigate("/login");
    } catch (err) {
      clearAuthToken();
      toast.add({
        type: "error",
        title: "Logout failed",
        description: err.response?.data?.message || "Please try again.",
      });
      navigate("/login");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <button
        type="button"
        aria-label="Close profile"
        className="absolute inset-0 bg-foreground/35 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-card p-6 shadow-[0_24px_60px_-28px_oklch(0.3_0.05_150/0.55)] ring-1 ring-border/70">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[22px] font-bold tracking-tight text-foreground">
              Profile
            </h2>
            <p className="mt-1 text-[14px] text-muted-foreground">
              Your account details
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-9 items-center justify-center rounded-xl border border-border/80 text-foreground hover:bg-muted"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>

        {loading && (
          <p className="text-[15px] text-muted-foreground">Loading profile...</p>
        )}

        {!loading && user && (
          <div className="space-y-5">
            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="group relative size-24 overflow-hidden rounded-full bg-primary/10 ring-2 ring-border/70 transition hover:ring-primary/40"
                aria-label="Change profile image"
              >
                {user.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt={user.name}
                    className="size-full object-cover"
                  />
                ) : (
                  <span className="flex size-full items-center justify-center text-[32px] font-bold text-primary">
                    {initial}
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 bg-foreground/55 py-1 text-center text-[11px] font-semibold text-primary-foreground opacity-0 transition group-hover:opacity-100">
                  {uploading ? "Uploading..." : "Add photo"}
                </span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageChange}
              />
              <p className="text-[13px] text-muted-foreground">
                Tap photo to upload
              </p>
            </div>

            {!editing ? (
              <>
                <div className="space-y-3 rounded-xl bg-muted/50 p-4 ring-1 ring-border/60">
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Name
                    </p>
                    <p className="mt-0.5 text-[15px] font-semibold text-foreground">
                      {user.name}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Phone
                    </p>
                    <p className="mt-0.5 text-[15px] font-semibold text-foreground">
                      {user.phone}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Email
                    </p>
                    <p className="mt-0.5 break-all text-[15px] font-semibold text-foreground">
                      {user.email}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Address
                    </p>
                    <p className="mt-0.5 text-[15px] font-semibold text-foreground">
                      {formatAddress(user.address)}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditing(true)}
                  className="h-11 w-full rounded-xl text-[15px] font-semibold"
                >
                  Edit details
                </Button>
              </>
            ) : (
              <form className="space-y-4" onSubmit={handleSave}>
                <div className="space-y-2">
                  <Label className="text-[13px] font-semibold">Name</Label>
                  <Input
                    name="name"
                    value={form.name}
                    onChange={handleFieldChange}
                    className="h-11 rounded-xl px-3.5 text-[15px]"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-[13px] font-semibold">Phone</Label>
                  <Input
                    name="phone"
                    value={form.phone}
                    onChange={handleFieldChange}
                    className="h-11 rounded-xl px-3.5 text-[15px]"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-[13px] font-semibold">Email</Label>
                  <Input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleFieldChange}
                    className="h-11 rounded-xl px-3.5 text-[15px]"
                    required
                  />
                </div>

                <div className="space-y-3 rounded-xl border border-border/70 p-3">
                  <p className="text-[13px] font-semibold text-foreground">
                    Address
                  </p>
                  <Input
                    name="line1"
                    value={form.address.line1}
                    onChange={handleAddressChange}
                    placeholder="Address line 1"
                    className="h-10 rounded-xl px-3.5 text-[14px]"
                    required
                  />
                  <Input
                    name="line2"
                    value={form.address.line2}
                    onChange={handleAddressChange}
                    placeholder="Address line 2"
                    className="h-10 rounded-xl px-3.5 text-[14px]"
                    required
                  />
                  <Input
                    name="line3"
                    value={form.address.line3}
                    onChange={handleAddressChange}
                    placeholder="Address line 3 (optional)"
                    className="h-10 rounded-xl px-3.5 text-[14px]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      name="city"
                      value={form.address.city}
                      onChange={handleAddressChange}
                      placeholder="City"
                      className="h-10 rounded-xl px-3.5 text-[14px]"
                      required
                    />
                    <Input
                      name="state"
                      value={form.address.state}
                      onChange={handleAddressChange}
                      placeholder="State"
                      className="h-10 rounded-xl px-3.5 text-[14px]"
                      required
                    />
                  </div>
                  <Input
                    name="pincode"
                    value={form.address.pincode}
                    onChange={handleAddressChange}
                    placeholder="Pincode"
                    className="h-10 rounded-xl px-3.5 text-[14px]"
                    required
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    type="submit"
                    disabled={saving}
                    className="h-11 flex-1 rounded-xl text-[15px] font-semibold"
                  >
                    {saving ? "Saving..." : "Save changes"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={saving}
                    onClick={handleCancelEdit}
                    className="h-11 flex-1 rounded-xl text-[15px] font-semibold"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}

            <Button
              type="button"
              variant="destructive"
              disabled={loggingOut || saving}
              onClick={handleLogout}
              className="h-11 w-full rounded-xl text-[15px] font-semibold"
            >
              {loggingOut ? "Logging out..." : "Logout"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
