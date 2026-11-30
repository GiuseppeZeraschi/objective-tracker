import { useNavigate } from 'react-router';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { useSelectedYear } from '@/features/review-years/useSelectedYear';
import { useCreateObjective } from './hooks';
import { ObjectiveForm } from './ObjectiveForm';
import { toObjectivePayload } from './schemas';

export function NewObjectivePage() {
  const { year, isLoading } = useSelectedYear();
  const create = useCreateObjective();
  const navigate = useNavigate();
  const toast = useToast();

  if (isLoading) return <Spinner />;
  if (!year) return <p>Create a review year first.</p>;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">New objective</h1>
      <p className="text-sm text-gray-600">Review year {year.name}</p>
      <ObjectiveForm
        submitLabel="Create objective"
        onCancel={() => navigate(`/objectives?year=${year.id}`)}
        onSubmit={async (v) => {
          try {
            const created = await create.mutateAsync({
              review_year_id: year.id,
              ...toObjectivePayload(v),
            });
            toast.success('Objective created');
            navigate(`/objectives/${created.id}`);
          } catch (e) {
            toast.error((e as Error).message);
          }
        }}
      />
    </div>
  );
}
