import { useSearchParams } from 'react-router-dom';
import UserManagement from './UserManagement';

export default function AdminUsers() {
  const [params] = useSearchParams();
  const status = ['pending', 'verified', 'suspended'].includes(params.get('status')) ? params.get('status') : '';
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="text-[24px] font-bold leading-8">Users</h1>
      <UserManagement key={status} initialStatus={status} />
    </div>
  );
}
