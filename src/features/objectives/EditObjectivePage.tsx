import { useNavigate, useParams } from 'react-router';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { useObjective, useUpdateObjective } from './hooks';
import { ObjectiveForm } from './ObjectiveForm';
import { toObjectivePayload } from './schemas';

export function EditObjectivePage() {
  const { id } = useParams();
  const { data: objective, isLoading } = useObjective(id);
  const update = useUpdateObjective();
  const navigate = useNavigate();
  const toast = useToast();

  if (isLoading) return <Spinner />;
  if (!objective) return <p>Objective not found.</p>;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Edit objective</h1>
      <ObjectiveForm
        submitLabel="Save changes"
        initial={{
          title: objective.title,
          description: objective.description ?? '',
          target_date: objective.target_date ?? '',
        }}
        onCancel={() => navigate(`/objectives/${objective.id}`)}
        onSubmit={async (v) => {
          try {
            await update.mutateAsync({ id: objective.id, ...toObjectivePayload(v) });
            toast.success('Objective updated');
            navigate(`/objectives/${objective.id}`);
          } catch (e) {
            toast.error((e as Error).message);
          }
        }}
      />
    </div>
  );
}
