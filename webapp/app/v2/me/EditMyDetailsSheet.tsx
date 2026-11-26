'use client';

import type { PersonProfile } from '@/lib/personTypes';
import { getMyFieldValues, setMyFieldValues } from '@/utils/membership-actions';
import { removeMyPhoto, setMyEmails, setMyPhones, setMyPhoto, updateMyProfile } from '@/utils/person-actions';
import { useApi } from '@/app/v2/_lib/useApi';
import { ErrorState, Sheet } from '@/app/v2/_components/flows/ui';
import { MenuRule } from '@/app/v2/_components/admin/shared';
import { applicable, CustomFieldsForm } from '@/app/v2/_components/people/CustomFields';
import { ProfileEditor, type ProfileActions } from '@/app/v2/_components/people/ProfileEditor';

/* US 1.0.7 (F016d): a member edits their own Annex details, first and last name included (#501). Other names, member type and membership stay with the admins. */

const actions: ProfileActions = {
  updateProfile: updateMyProfile,
  setEmails: setMyEmails,
  setPhones: setMyPhones,
  setPhoto: setMyPhoto,
  removePhoto: removeMyPhoto,
};

export function EditMyDetailsSheet({
  open,
  onClose,
  displayName,
  profile,
  refreshError,
  onRetryRefresh,
  onSaved,
  onPhotoChanged,
}: {
  open: boolean;
  onClose: () => void;
  displayName: string;
  profile: PersonProfile;
  refreshError: Error | null;
  onRetryRefresh: () => void;
  onSaved: (message: string) => void;
  onPhotoChanged: () => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Edit my details" description="What you share here is kept with your member number. Approved members see your emails and phones in the members roster. Your membership and sign-in details are managed by an admin.">
      {refreshError && <div className="mb-4"><ErrorState title="Your profile did not refresh" error={refreshError} onRetry={onRetryRefresh} /></div>}
      <ProfileEditor mode="member" displayName={displayName} profile={profile} actions={actions} onSaved={onSaved} onPhotoChanged={onPhotoChanged} />
      <MyFields personType={profile.personType} onSaved={onSaved} />
    </Sheet>
  );
}

/** The custom fields an admin allows members to edit. Nothing is drawn when there are none. */
function MyFields({ personType, onSaved }: { personType: PersonProfile['personType']; onSaved: (message: string) => void }) {
  const values = useApi('my-fields', getMyFieldValues);
  if (values.error) return <ErrorState title="More details didn’t load" error={values.error} onRetry={values.refetch} />;
  const editable = applicable(values.data ?? [], personType).filter((v) => v.field.memberEditable);
  if (editable.length === 0) return null;
  return (
    <>
      <MenuRule />
      <CustomFieldsForm
        key={editable.map((v) => `${v.field.id}:${JSON.stringify(v.value)}`).join('|')}
        title="More details"
        note="SAPAA asks members to keep these up to date."
        values={editable}
        save={setMyFieldValues}
        onSaved={() => onSaved('Your details were saved.')}
      />
    </>
  );
}
