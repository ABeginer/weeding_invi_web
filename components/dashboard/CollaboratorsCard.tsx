"use client";

import * as React from "react";
import { Lock, Trash2, UserPlus, Users } from "lucide-react";
import {
  addCollaborator,
  listCollaborators,
  removeCollaborator,
  type WeddingCollaborator,
} from "@/lib/api";
import type { WeddingPlan } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";

interface CollaboratorsCardProps {
  weddingId: string;
  plan: WeddingPlan;
  onOpenUpgrade?: (plan: "pro" | "vip") => void;
}

export function CollaboratorsCard({
  weddingId,
  plan,
  onOpenUpgrade,
}: CollaboratorsCardProps) {
  const { showToast } = useToast();
  const isPaid = plan !== "free";
  const [items, setItems] = React.useState<WeddingCollaborator[]>([]);
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(isPaid);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!isPaid) return;
    let cancelled = false;
    listCollaborators(weddingId)
      .then((res) => {
        if (!cancelled) setItems(res.items);
      })
      .catch(() => {
        // Bỏ qua nếu người xem là cộng tác viên không phải chủ thiệp
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isPaid, weddingId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setError("Vui lòng nhập email người đồng quản lý.");
      return;
    }
    setSaving(true);
    try {
      const created = await addCollaborator(weddingId, trimmed);
      setItems((prev) =>
        prev.some((c) => c.id === created.id) ? prev : [...prev, created],
      );
      setEmail("");
      showToast(`Đã cấp quyền đồng quản lý cho ${created.email}`, "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể thêm người đồng quản lý.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (collab: WeddingCollaborator) => {
    try {
      await removeCollaborator(weddingId, collab.id);
      setItems((prev) => prev.filter((c) => c.id !== collab.id));
      showToast(`Đã thu hồi quyền của ${collab.email}`, "info");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Không thể xóa người đồng quản lý.",
        "error",
      );
    }
  };

  return (
    <Card className="space-y-3 p-4 sm:p-5 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 font-sans text-base font-semibold text-fg">
            <Users className="h-4 w-4 text-accent-text" aria-hidden="true" />
            <span>Đồng quản lý (Cô dâu · Chú rể · Gia đình)</span>
          </h3>
          <p className="mt-0.5 text-xs text-fg-muted">
            Mời tối đa 3 email cùng chỉnh sửa thiệp, nhập danh sách khách mời và theo dõi phản hồi tham dự mà không cần dùng chung 1 tài khoản.
          </p>
        </div>
      </div>

      {!isPaid ? (
        <div className="rounded-xl border border-dashed border-border bg-bg/60 p-4 text-center">
          <Lock className="mx-auto h-5 w-5 text-fg-muted" aria-hidden="true" />
          <p className="mt-2 text-xs font-medium text-fg">
            Tính năng Đồng quản lý dành cho gói Standard &amp; Pro
          </p>
          {onOpenUpgrade && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              className="mt-3"
              onClick={() => onOpenUpgrade("pro")}
            >
              Nâng cấp lên Standard ngay
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <form onSubmit={handleAdd} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                label="Email người đồng quản lý"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
                placeholder="vi-du: chure@gmail.com"
                error={error ?? undefined}
                disabled={saving || items.length >= 3}
              />
            </div>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              loading={saving}
              disabled={saving || items.length >= 3}
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Thêm ({items.length}/3)</span>
            </Button>
          </form>

          {loading ? (
            <p className="text-xs text-fg-muted">Đang tải danh sách...</p>
          ) : items.length > 0 ? (
            <ul className="divide-y divide-border rounded-xl border border-border bg-bg">
              {items.map((collab) => (
                <li
                  key={collab.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <span className="truncate font-medium text-fg">{collab.email}</span>
                  <button
                    type="button"
                    onClick={() => void handleRemove(collab)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] text-danger-fg hover:bg-danger-bg"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    <span>Gỡ</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] text-fg-muted">
              Chưa có người đồng quản lý nào. Sau khi thêm, người đó chỉ cần đăng nhập bằng email vừa mời là sẽ thấy thiệp trong Dashboard.
            </p>
          )}
        </div>
      )}
    </Card>
  );
}
