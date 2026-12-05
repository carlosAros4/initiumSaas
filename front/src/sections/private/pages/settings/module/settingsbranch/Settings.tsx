import { useState } from 'react';
import styles from './Settings.module.css';
import { ProfilesTab } from './tabs/profile/ProfilesTab';
import { Users } from './tabs/users/Users';
import LockPersonOutlinedIcon from '@mui/icons-material/LockPersonOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import PageHeader from '../../../../../transversal/ui/PageHeader/PageHeader';
import SegmentedTabs from '../../../../../transversal/ui/SegmentedTabs/SegmentedTabs';

type TabKey = 'users' | 'profiles' | 'users2';

const tabs = [
  { key: 'users' as TabKey, label: 'Usuarios', icon: <PeopleAltOutlinedIcon /> },
  { key: 'profiles' as TabKey, label: 'Perfiles', icon: <BadgeOutlinedIcon /> },
];

export const Settings = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('users');

  const renderContent = () => {
    switch (activeTab) {
      case 'users':
        return <Users />;
      case 'profiles':
        return <ProfilesTab />;
    }
  };

  return (
    <div className={styles.container}>
      <PageHeader
        icon={<LockPersonOutlinedIcon />}
        title="Accesos de sucursal"
        subtitle="Administra los usuarios de la sucursal y los perfiles con sus permisos."
      />
      <div className={styles.tabBar}>
        <SegmentedTabs tabs={tabs} value={activeTab} onChange={setActiveTab} ariaLabel="Secciones de accesos" />
      </div>
      <div className={styles.content}>
        {renderContent()}
      </div>
    </div>
  );
};

export default Settings;
