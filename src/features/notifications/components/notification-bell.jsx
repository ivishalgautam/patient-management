"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadCount,
} from "@/hooks/use-leads-module";
import { formatDateTime } from "@/features/leads/components/shared";

// Header bell: unread count (polled) and the latest notifications.
export default function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { data: unread = 0 } = useUnreadCount();
  const { data: res } = useNotifications({ limit: 15 }, { enabled: open });
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const items = res?.data ?? [];

  const openItem = (n) => {
    if (!n.read_at) markRead.mutate(n.id);
    setOpen(false);
    if (n.link) router.push(n.link);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="secondary" size="icon" className="relative size-10 rounded-full" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
          <Bell className="size-4" />
          {unread > 0 && (
            <span className="bg-primary text-primary-foreground ring-card absolute -top-1 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] leading-none ring-2">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-96 rounded-xl p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <span className="text-sm font-medium">Notifications</span>
          {unread > 0 && (
            <button type="button" className="text-muted-foreground hover:text-foreground text-xs" onClick={() => markAll.mutate()}>
              Mark all read
            </button>
          )}
        </div>
        <ul className="max-h-96 overflow-y-auto">
          {items.length === 0 && <li className="text-muted-foreground px-3 py-10 text-center text-sm">No notifications</li>}
          {items.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => openItem(n)}
                className={`hover:bg-muted/60 block w-full border-b px-4 py-2.5 text-left text-sm ${n.read_at ? "text-muted-foreground" : "bg-primary/5"}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className={n.read_at ? "" : "font-medium"}>{n.title}</span>
                  {!n.read_at && <span className="bg-primary mt-1.5 h-2 w-2 shrink-0 rounded-full" aria-label="Unread" />}
                </div>
                {n.body && <p className="text-muted-foreground line-clamp-2 text-xs">{n.body}</p>}
                <p className="text-muted-foreground/80 text-[11px]">{formatDateTime(n.created_at)}</p>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
