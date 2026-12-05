import { Button } from '../../components/ui';
import { Badge, statusTone } from '../../components/ui';
import { cld, timeAgo } from '../../utils/format';

// One report in a list: thumbnail, "Post by name", reason, time and Review.
export default function ReportRow({ report, onReview }) {
  const post = report.post;
  return (
    <li className="flex items-center gap-3 rounded-card border border-line bg-surface p-3 shadow-card">
      {post?.imageUrl
        ? <img src={cld(post.imageUrl, 'f_auto,q_auto,w_160,h_160,c_fill')} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
        : <div className="h-14 w-14 shrink-0 rounded-lg bg-canvas" aria-hidden="true" />}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">Post by {post?.user?.name || 'unknown'}</p>
        <p className="truncate text-[13px] text-ink-500">{report.reason}</p>
        <p className="text-[12px] text-ink-500">{timeAgo(report.createdAt)} · reported by {report.reporter?.name || 'unknown'}</p>
      </div>
      {report.status === 'open'
        ? <Button variant="secondary" onClick={() => onReview(report)}>Review</Button>
        : <Badge tone={statusTone[report.status]} className="capitalize">{report.status}</Badge>}
    </li>
  );
}
