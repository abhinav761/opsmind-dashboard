import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/app/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export default function Profile() {
  const { user } = useAuth();
  const [displayNameInput, setDisplayNameInput] = useState("");
  const [roleInput, setRoleInput] = useState("");
  const [timezoneInput, setTimezoneInput] = useState("");
  const [avatarUrlInput, setAvatarUrlInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setDisplayNameInput(
        user?.user_metadata?.display_name ||
          user?.user_metadata?.full_name ||
          "",
      );
      setRoleInput(user?.user_metadata?.role || "Engineering lead");
      setTimezoneInput(
        user?.user_metadata?.timezone || "UTC−5 / America/New_York",
      );
      setAvatarUrlInput(user?.user_metadata?.avatar_url || "");
    }
  }, [user]);

  const userEmail = user?.email || "";

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          display_name: displayNameInput,
          full_name: displayNameInput,
          role: roleInput,
          timezone: timezoneInput,
          avatar_url: avatarUrlInput,
        },
      });
      if (error) throw error;
      toast.success("Profile updated successfully!");
    } catch (error: any) {
      toast.error(error.message || "Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Edit Profile"
      subtitle="Manage your public identity in OpsMind"
    >
      <div className="max-w-2xl mx-auto">
        <section className="card-surface rounded-lg p-6">
          <header className="mb-5">
            <h3 className="font-display font-semibold">Profile Settings</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Update your display details, role, and timezone
            </p>
          </header>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Display name
                </Label>
                <Input
                  value={displayNameInput}
                  onChange={(e) => setDisplayNameInput(e.target.value)}
                  className="bg-muted/30 border-border"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Email</Label>
                <Input
                  value={userEmail}
                  disabled
                  type="email"
                  className="bg-muted/30 border-border disabled:opacity-60 disabled:cursor-not-allowed"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Role</Label>
                <Input
                  value={roleInput}
                  onChange={(e) => setRoleInput(e.target.value)}
                  className="bg-muted/30 border-border"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Timezone
                </Label>
                <Input
                  value={timezoneInput}
                  onChange={(e) => setTimezoneInput(e.target.value)}
                  className="bg-muted/30 border-border"
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label className="text-xs text-muted-foreground">
                  Avatar URL
                </Label>
                <Input
                  value={avatarUrlInput}
                  onChange={(e) => setAvatarUrlInput(e.target.value)}
                  placeholder="https://example.com/avatar.png"
                  className="bg-muted/30 border-border"
                />
              </div>
            </div>
            <div className="flex justify-end mt-6 pt-4 border-t border-border/50">
              <Button
                type="submit"
                disabled={isSaving}
                size="sm"
                className="bg-gradient-primary text-primary-foreground"
              >
                {isSaving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </DashboardLayout>
  );
}
