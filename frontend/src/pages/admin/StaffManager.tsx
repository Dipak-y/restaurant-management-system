
import { useEffect, useState } from "react";
import {
  RefreshCw,
  Users,
  AlertCircle,
  Plus,
  Eye,
  Pencil,
  Trash2,
  X,
  Save,
  Upload,
  FileText,
  KeyRound,
} from "lucide-react";
import api from "../../services/api";

interface StaffDocument {
  id: number;
  title: string;
  file: string;
  uploaded_at: string;
}

interface Staff {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  phone: string;
  profile_image: string | null;
  is_active: boolean;
  must_change_password: boolean;
  created_at: string;
  documents: StaffDocument[];
}

type ModalMode = "add" | "edit" | "view" | null;

interface StaffForm {
  username: string;
  password: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  phone: string;
  profile_image: File | null;
}

const emptyForm: StaffForm = {
  username: "",
  password: "",
  first_name: "",
  last_name: "",
  email: "",
  role: "WAITER",
  phone: "",
  profile_image: null,
};

export default function StaffManager() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [modal, setModal] = useState<ModalMode>(null);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [form, setForm] = useState<StaffForm>(emptyForm);

  const [documentTitle, setDocumentTitle] = useState("");
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [uploadingDocument, setUploadingDocument] = useState(false);

  const fetchStaff = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("accounts/staff/");

      const staffData: Staff[] = Array.isArray(response.data)
        ? response.data
        : response.data.results || [];

      setStaff(staffData);

      if (selectedStaff) {
        const updated = staffData.find(
          (member) => member.id === selectedStaff.id
        );
        if (updated) setSelectedStaff(updated);
      }
    } catch (err: any) {
      setError(
        err.response?.data?.detail || "Unable to load staff members."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
    // Initial load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePasswordReset = async (member: Staff) => {
    const password = window.prompt(`Set a temporary password for ${member.username}. They must change it at next login.`);
    if (!password) return;
    try {
      await api.post(`accounts/staff/${member.id}/reset-password/`, { new_password: password });
      window.alert("Password reset. The staff member will be required to change it at next login.");
    } catch (err: any) {
      window.alert(err.response?.data?.new_password?.join(" ") || err.response?.data?.detail || "Unable to reset password.");
    }
  };

  const openAddModal = () => {
    setForm(emptyForm);
    setSelectedStaff(null);
    setModal("add");
  };

  const openEditModal = (member: Staff) => {
    setSelectedStaff(member);
    setForm({
      username: member.username,
      password: "",
      first_name: member.first_name || "",
      last_name: member.last_name || "",
      email: member.email || "",
      role: member.role,
      phone: member.phone || "",
      profile_image: null,
    });
    setModal("edit");
  };

  const openViewModal = async (member: Staff) => {
    try {
      const response = await api.get(`accounts/staff/${member.id}/`);
      setSelectedStaff(response.data);
      setModal("view");
    } catch (err: any) {
      alert(err.response?.data?.detail || "Unable to load staff details.");
    }
  };

  const closeModal = () => {
    setModal(null);
    setSelectedStaff(null);
    setForm(emptyForm);
    setDocumentTitle("");
    setDocumentFile(null);
  };

  const handleFormChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSaving(true);

      const formData = new FormData();

      if (modal === "add") {
        formData.append("username", form.username);
        formData.append("password", form.password);
      }

      formData.append("first_name", form.first_name);
      formData.append("last_name", form.last_name);
      formData.append("email", form.email);
      formData.append("role", form.role);
      formData.append("phone", form.phone);

      if (form.profile_image) {
        formData.append("profile_image", form.profile_image);
      }

      if (modal === "add") {
        await api.post("accounts/register/", formData);
        alert("Staff member created successfully.");
      } else if (modal === "edit" && selectedStaff) {
        await api.patch(
          `accounts/staff/${selectedStaff.id}/`,
          formData
        );
        alert("Staff information updated successfully.");
      }

      closeModal();
      await fetchStaff();
    } catch (err: any) {
      const data = err.response?.data;
      const message =
        typeof data === "object"
          ? Object.entries(data)
              .map(([key, value]) => `${key}: ${value}`)
              .join("\n")
          : "Unable to save staff information.";

      alert(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStaff = async (member: Staff) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${member.username}?`
    );

    if (!confirmed) return;

    try {
      await api.delete(`accounts/staff/${member.id}/delete/`);
      alert("Staff member deleted successfully.");
      await fetchStaff();
    } catch (err: any) {
      alert(
        err.response?.data?.detail || "Unable to delete staff member."
      );
    }
  };

  const handleStatusChange = async (member: Staff) => {
    const action = member.is_active ? "deactivate" : "activate";

    if (!window.confirm(`Are you sure you want to ${action} ${member.username}?`)) {
      return;
    }

    try {
      await api.patch(`accounts/staff/${member.id}/status/`, {
        is_active: !member.is_active,
      });

      await fetchStaff();
    } catch (err: any) {
      alert(
        err.response?.data?.detail || "Unable to update staff status."
      );
    }
  };

  const handleDocumentUpload = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedStaff || !documentFile || !documentTitle.trim()) {
      alert("Please enter a document title and select a file.");
      return;
    }

    try {
      setUploadingDocument(true);

      const formData = new FormData();
      formData.append("title", documentTitle);
      formData.append("file", documentFile);

      await api.post(
        `accounts/staff/${selectedStaff.id}/documents/`,
        formData
      );

      const response = await api.get(
        `accounts/staff/${selectedStaff.id}/`
      );

      setSelectedStaff(response.data);
      setDocumentTitle("");
      setDocumentFile(null);

      alert("Document uploaded successfully.");
      await fetchStaff();
    } catch (err: any) {
      alert(
        err.response?.data?.detail || "Unable to upload document."
      );
    } finally {
      setUploadingDocument(false);
    }
  };

  const handleDocumentDelete = async (documentId: number) => {
    if (!window.confirm("Delete this document?")) return;

    try {
      await api.delete(`accounts/documents/${documentId}/`);

      if (selectedStaff) {
        const response = await api.get(
          `accounts/staff/${selectedStaff.id}/`
        );
        setSelectedStaff(response.data);
      }

      await fetchStaff();
    } catch (err: any) {
      alert(
        err.response?.data?.detail || "Unable to delete document."
      );
    }
  };

  const updateField = (
    name: keyof StaffForm,
    value: string | File | null
  ) => {
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Staff Management</h2>
          <p className="mt-1 text-sm text-ink-muted">
            View and manage your restaurant staff.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={fetchStaff}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border bg-surface px-4 py-2 text-sm hover:bg-surface-2"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={openAddModal}
            className="flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand"
          >
            <Plus size={17} />
            Add Staff
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-ink-muted">Total Staff</p>
            <Users className="text-aqua" />
          </div>
          <h3 className="mt-3 text-2xl font-bold">{staff.length}</h3>
        </div>

        <div className="rounded-2xl border bg-surface p-5 shadow-sm">
          <p className="text-sm text-ink-muted">Active Staff</p>
          <h3 className="mt-3 text-2xl font-bold">
            {staff.filter((member) => member.is_active).length}
          </h3>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-xl bg-danger/15 p-4 text-sm text-danger">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Staff Table */}
      {loading ? (
        <div className="rounded-2xl border bg-surface p-10 text-center text-ink-muted">
          Loading staff members...
        </div>
      ) : !error && staff.length === 0 ? (
        <div className="rounded-2xl border bg-surface p-10 text-center text-ink-muted">
          No staff members found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border bg-surface shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-surface-2 text-ink-muted">
              <tr>
                <th className="px-5 py-4">Staff Member</th>
                <th className="px-5 py-4">Role</th>
                <th className="px-5 py-4">Phone</th>
                <th className="px-5 py-4">Email</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {staff.map((member) => (
                <tr key={member.id} className="hover:bg-surface-2">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      {member.profile_image ? (
                        <img
                          src={member.profile_image}
                          alt={member.username}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand/20 font-bold text-aqua">
                          {member.username.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div>
                        <p className="font-semibold">
                          {member.first_name || member.last_name
                            ? `${member.first_name} ${member.last_name}`
                            : member.username}
                        </p>
                        <p className="text-xs text-ink-faint">
                          @{member.username}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">{member.role}</td>
                  <td className="px-5 py-4">{member.phone || "—"}</td>
                  <td className="px-5 py-4">{member.email || "—"}</td>

                  <td className="px-5 py-4">
                    <button
                      onClick={() => handleStatusChange(member)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        member.is_active
                          ? "bg-ok/15 text-ok"
                          : "bg-danger/15 text-danger"
                      }`}
                    >
                      {member.is_active ? "Active" : "Inactive"}
                    </button>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        title="View details"
                        onClick={() => openViewModal(member)}
                        className="rounded-lg p-2 text-info hover:bg-info/15"
                      >
                        <Eye size={17} />
                      </button>

                      <button
                        title="Edit staff"
                        onClick={() => openEditModal(member)}
                        className="rounded-lg p-2 text-aqua hover:bg-brand/10"
                      >
                        <Pencil size={17} />
                      </button>

                      <button title="Reset password" onClick={() => void handlePasswordReset(member)} className="rounded-lg p-2 text-warn hover:bg-warn/15"><KeyRound size={17}/></button>

                      <button
                        title="Delete staff"
                        onClick={() => handleDeleteStaff(member)}
                        className="rounded-lg p-2 text-danger hover:bg-danger/15"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Modal */}
      {(modal === "add" || modal === "edit") && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-surface p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold">
                {modal === "add" ? "Add New Staff" : "Edit Staff"}
              </h3>
              <button onClick={closeModal}>
                <X />
              </button>
            </div>

            <form onSubmit={handleSaveStaff} className="space-y-4">
              {modal === "add" && (
                <>
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Username *
                    </label>
                    <input
                      name="username"
                      value={form.username}
                      onChange={handleFormChange}
                      required
                      className="w-full rounded-lg border p-3"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Password *
                    </label>
                    <input
                      name="password"
                      type="password"
                      value={form.password}
                      onChange={handleFormChange}
                      required
                      minLength={8}
                      className="w-full rounded-lg border p-3"
                    />
                  </div>
                </>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    First Name
                  </label>
                  <input
                    name="first_name"
                    value={form.first_name}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border p-3"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Last Name
                  </label>
                  <input
                    name="last_name"
                    value={form.last_name}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border p-3"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Email
                </label>
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleFormChange}
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Phone
                  </label>
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border p-3"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Role *
                  </label>
                  <select
                    name="role"
                    value={form.role}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border p-3"
                  >
                    <option value="WAITER">Waiter</option>
                    <option value="KITCHEN">Kitchen</option>
                    <option value="MANAGER">Manager</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Profile Image
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    updateField("profile_image", e.target.files?.[0] || null)
                  }
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-lg border px-5 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-brand px-5 py-2 font-semibold text-white hover:bg-brand disabled:opacity-50"
                >
                  <Save size={16} />
                  {saving ? "Saving..." : "Save Staff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Staff Details Modal */}
      {modal === "view" && selectedStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-surface p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-bold">Staff Profile</h3>
              <button onClick={closeModal}>
                <X />
              </button>
            </div>

            <div className="mb-6 flex items-center gap-4">
              {selectedStaff.profile_image ? (
                <img
                  src={selectedStaff.profile_image}
                  alt={selectedStaff.username}
                  className="h-20 w-20 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-brand/20 text-2xl font-bold text-aqua">
                  {selectedStaff.username.charAt(0).toUpperCase()}
                </div>
              )}

              <div>
                <h4 className="text-xl font-bold">
                  {selectedStaff.first_name} {selectedStaff.last_name}
                </h4>
                <p className="text-sm text-ink-muted">
                  @{selectedStaff.username}
                </p>
                <p className="mt-1 text-sm font-semibold text-aqua">
                  {selectedStaff.role}
                </p>
              </div>
            </div>

            <div className="mb-6 grid gap-4 rounded-xl bg-surface-2 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-ink-muted">Email</p>
                <p className="font-medium">{selectedStaff.email || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Phone</p>
                <p className="font-medium">{selectedStaff.phone || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Status</p>
                <p className="font-medium">
                  {selectedStaff.is_active ? "Active" : "Inactive"}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Joined</p>
                <p className="font-medium">
                  {new Date(selectedStaff.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>

            {/* Documents */}
            <div className="mb-4">
              <h4 className="mb-3 font-bold">Staff Documents</h4>

              {selectedStaff.documents?.length ? (
                <div className="space-y-2">
                  {selectedStaff.documents.map((document) => (
                    <div
                      key={document.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="text-aqua" size={20} />
                        <div>
                          <p className="font-medium">{document.title}</p>
                          <p className="text-xs text-ink-muted">
                            {new Date(document.uploaded_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <a
                          href={document.file}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-medium text-info hover:underline"
                        >
                          View / Download
                        </a>
                        <button
                          onClick={() => handleDocumentDelete(document.id)}
                          className="text-sm font-medium text-danger hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg bg-surface-2 p-4 text-sm text-ink-muted">
                  No documents uploaded yet.
                </p>
              )}
            </div>

            {/* Upload Document */}
            <form
              onSubmit={handleDocumentUpload}
              className="space-y-3 rounded-xl border border-dashed p-4"
            >
              <h4 className="font-semibold">Upload New Document</h4>

              <input
                type="text"
                placeholder="Document title (e.g. Citizenship, CV)"
                value={documentTitle}
                onChange={(e) => setDocumentTitle(e.target.value)}
                className="w-full rounded-lg border p-3"
              />

              <input
                type="file"
                onChange={(e) =>
                  setDocumentFile(e.target.files?.[0] || null)
                }
                className="w-full text-sm"
              />

              <button
                type="submit"
                disabled={uploadingDocument}
                className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand disabled:opacity-50"
              >
                <Upload size={16} />
                {uploadingDocument ? "Uploading..." : "Upload Document"}
              </button>
            </form>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => openEditModal(selectedStaff)}
                className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white"
              >
                <Pencil size={16} />
                Edit Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
