import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { Heading } from '../components/atoms';
import { SegmentedControl } from '../components/molecules';
import { StudentTemplate, TeacherTemplate } from '../components/templates';
import { IntervalsTab } from '../lab/IntervalsTab';
import { KeyboardTab } from '../lab/KeyboardTab';
import { ScalesTab } from '../lab/ScalesTab';
import { LAB_PATH, LAB_TABS, type LabTab, labTabPath } from '../lab/enabled';
import { CLEAN_INTERVALS } from '../lab/intervals-state';
import { CLEAN } from '../lab/keyboard-state';
import { CLEAN_SCALES } from '../lab/scales-state';

const isLabTab = (tab: string | undefined): tab is LabTab =>
  (LAB_TABS as readonly (string | undefined)[]).includes(tab);

/**
 * Laboratório musical, for the student and the teacher: a place to explore, with no grade and nothing
 * saved. `/lab` and an unknown tab open the Teclado (docs/laboratorio). What each tab has built is kept
 * here, so it is still there after another tab; leaving the Laboratório starts it over.
 */
export function LabPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { tab } = useParams();
  const [keyboard, setKeyboard] = useState(CLEAN);
  const [scales, setScales] = useState(CLEAN_SCALES);
  const [intervals, setIntervals] = useState(CLEAN_INTERVALS);
  const [names, setNames] = useState(true);
  if (!isLabTab(tab)) return <Navigate to={LAB_PATH} replace />;

  const shared = { names, onNames: setNames };
  const content = (
    // on a computer, two columns for the tabs and for what `LabFrame` draws; on a phone it is not there
    <div className="contents lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-x-10 lg:gap-y-5">
      <SegmentedControl
        label={t('lab.tabs.label')}
        value={tab}
        fitText
        // in place of the address of the other tab: "voltar" leaves the Laboratório
        onChange={(next) => void navigate(labTabPath(next), { replace: true })}
        options={LAB_TABS.map((value) => ({ value, label: t(`lab.tabs.${value}`) }))}
      />
      {tab === 'keyboard' && <KeyboardTab state={keyboard} onState={setKeyboard} {...shared} />}
      {tab !== 'keyboard' && (
        <div className="contents font-note-names">
          {tab === 'scales' && <ScalesTab state={scales} onState={setScales} {...shared} />}
          {tab === 'intervals' && <IntervalsTab state={intervals} onState={setIntervals} {...shared} />}
        </div>
      )}
    </div>
  );
  if (user?.kind === 'teacher') return <TeacherTemplate title={t('lab.title')}>{content}</TeacherTemplate>;
  return (
    <StudentTemplate wide back={{ to: '/student', label: t('common.back') }}>
      <Heading level={1} size="page">
        {t('lab.title')}
      </Heading>
      {content}
    </StudentTemplate>
  );
}
