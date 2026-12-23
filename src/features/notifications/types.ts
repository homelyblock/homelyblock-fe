export type AppNotification = {
  id: string;
  type: string;
  params: Record<string, string>;
  /** In-app route for the record this is about. */
  path: string;
  isRead: boolean;
  createdAt: string;
};

export type PaginatedNotifications = {
  items: AppNotification[];
  page: number;
  limit: number;
  total: number;
  unread: number;
};

export type PushConfig = { enabled: boolean; publicKey: string | null };
