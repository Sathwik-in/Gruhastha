import React, { useState } from 'react';
import {
  Bell,
  Check,
  Trash2,
  AlertTriangle,
  Zap,
  Repeat,
  ShieldCheck,
  CheckCheck,
  Clock,
  ArrowRight
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Tabs } from '../ui/Tabs';
import { Notification } from '../../types';
import { formatRelativeDate } from '../../utils/formatters';

interface NotificationsViewProps {
  notifications: Notification[];
  onMarkRead: (id: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onDismiss: (id: string) => Promise<void>;
  onNavigate: (section: string) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onDismiss,
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState('all');

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'bill_due':
      case 'bill_overdue':
        return <Zap className="w-5 h-5 text-amber-500" />;
      case 'subscription_renewal':
        return <Repeat className="w-5 h-5 text-purple-500" />;
      case 'warranty_expiry':
        return <ShieldCheck className="w-5 h-5 text-neutral-300" />;
      case 'budget_warning':
        return <AlertTriangle className="w-5 h-5 text-rose-500" />;
      default:
        return <Bell className="w-5 h-5 text-neutral-300" />;
    }
  };

  const filtered = notifications.filter(n => {
    if (activeTab === 'unread') return !n.is_read;
    if (activeTab === 'bills') return n.type.includes('bill');
    if (activeTab === 'subscriptions') return n.type.includes('subscription');
    if (activeTab === 'warranties') return n.type.includes('warranty');
    return true;
  });

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <Card frosted padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Tabs
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: 'all', label: 'All Notifications', count: notifications.length },
              { id: 'unread', label: 'Unread', count: unreadCount },
              { id: 'bills', label: 'Bill Reminders' },
              { id: 'subscriptions', label: 'Subscriptions' },
              { id: 'warranties', label: 'Warranties & AMC' },
            ]}
          />

          {unreadCount > 0 && (
            <Button
              variant="glass"
              icon={<CheckCheck className="w-4 h-4" />}
              onClick={onMarkAllRead}
              className="text-xs"
            >
              Mark All Read
            </Button>
          )}
        </div>
      </Card>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <Card frosted padding="lg" className="text-center py-12">
            <Bell className="w-10 h-10 text-slate-400 mx-auto mb-3 opacity-60" />
            <p className="text-base font-bold text-slate-800 dark:text-slate-200">No notifications here</p>
            <p className="text-xs text-slate-500 mt-1">You're completely on top of all household responsibilities!</p>
          </Card>
        ) : (
          filtered.map(notif => (
            <Card
              key={notif.id}
              frosted
              padding="md"
              className={`space-y-3 transition-all ${
                notif.is_read
                  ? 'opacity-70 hover:opacity-100'
                  : 'border-white/20 bg-white/[0.04] shadow-md'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 flex-shrink-0 mt-0.5">
                    {getNotificationIcon(notif.type)}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                        {notif.title}
                      </h4>
                      {!notif.is_read && (
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {notif.message}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-0.5">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatRelativeDate(notif.created_at)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {notif.link && (
                    <Button
                      size="sm"
                      variant="glass"
                      icon={<ArrowRight className="w-3.5 h-3.5" />}
                      onClick={() => onNavigate(notif.link!.replace('/', ''))}
                      className="text-xs py-1"
                    >
                      Resolve
                    </Button>
                  )}
                  {!notif.is_read && (
                    <button
                      onClick={() => onMarkRead(notif.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
                      title="Mark as read"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => onDismiss(notif.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950"
                    title="Dismiss"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};
