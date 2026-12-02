import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileCheck2,
  PauseCircle,
  XCircle,
} from 'lucide-react';
import type {
  AccountStatus,
  ApprovalStatus,
  AvailabilityStatus,
  DocumentStatus,
  InquiryStatus,
} from '../types/marketplace';

type AnyStatus =
  | AvailabilityStatus
  | ApprovalStatus
  | InquiryStatus
  | DocumentStatus
  | AccountStatus;

const STATUS_CONFIG: Record<
  AnyStatus,
  { label: string; colorClass: string; Icon: typeof CheckCircle2 }
> = {
  available: { label: 'Available', colorClass: 'text-emerald-700', Icon: CheckCircle2 },
  reserved: { label: 'Reserved', colorClass: 'text-amber-700', Icon: Clock },
  leased: { label: 'Leased', colorClass: 'text-slate-600', Icon: PauseCircle },
  maintenance: { label: 'Maintenance', colorClass: 'text-amber-700', Icon: AlertCircle },

  pending_review: { label: 'Pending Approval', colorClass: 'text-amber-700', Icon: Clock },
  approved: { label: 'Approved', colorClass: 'text-emerald-700', Icon: CheckCircle2 },
  rejected: { label: 'Rejected', colorClass: 'text-rose-700', Icon: XCircle },
  changes_requested: { label: 'Changes Requested', colorClass: 'text-amber-700', Icon: AlertCircle },

  submitted: { label: 'Submitted', colorClass: 'text-slate-700', Icon: Clock },
  under_review: { label: 'Under Review', colorClass: 'text-amber-700', Icon: Clock },
  tour_scheduled: { label: 'Tour Scheduled', colorClass: 'text-emerald-700', Icon: FileCheck2 },
  declined: { label: 'Declined', colorClass: 'text-rose-700', Icon: XCircle },
  withdrawn: { label: 'Withdrawn', colorClass: 'text-slate-500', Icon: PauseCircle },

  pending: { label: 'Pending Verification', colorClass: 'text-amber-700', Icon: Clock },
  verified: { label: 'Verified', colorClass: 'text-emerald-700', Icon: CheckCircle2 },

  active: { label: 'Active', colorClass: 'text-emerald-700', Icon: CheckCircle2 },
  suspended: { label: 'Suspended', colorClass: 'text-rose-700', Icon: XCircle },
};

export function StatusText({ status }: { status: AnyStatus }) {
  const cfg = STATUS_CONFIG[status] || {
    label: status,
    colorClass: 'text-slate-600',
    Icon: Clock,
  };
  const Icon = cfg.Icon;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${cfg.colorClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
