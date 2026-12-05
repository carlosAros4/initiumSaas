import { useState } from 'react';
import styles from './Config.module.css';
import SiteTab from './tabs/site/SiteTab';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import LanguageOutlinedIcon from '@mui/icons-material/LanguageOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import PageHeader from '../../../../transversal/ui/PageHeader/PageHeader';
import SegmentedTabs from '../../../../transversal/ui/SegmentedTabs/SegmentedTabs';

type TabKey = 'site' | 'test1' | 'test2';

const tabs = [
  { key: 'site' as TabKey, label: 'Sitio', icon: <LanguageOutlinedIcon /> },
  { key: 'test1' as TabKey, label: 'Test 1', icon: <ScienceOutlinedIcon /> },
  { key: 'test2' as TabKey, label: 'Test 2', icon: <ScienceOutlinedIcon /> },
];

export const Config = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('site');

  const renderContent = () => {
    switch (activeTab) {
      case 'site':
        return <SiteTab />;
      case 'test1':
        return <p>Contenido Test 1</p>;
      case 'test2':
        return <p>Contenido Test 2</p>;
    }
  };

  return (
    <div className={styles.container}>
      <PageHeader
        icon={<StorefrontOutlinedIcon />}
        title="Configuración de ventas"
        subtitle="Configura el sitio público de ventas de tu empresa."
      />
      <div className={styles.tabBar}>
        <SegmentedTabs tabs={tabs} value={activeTab} onChange={setActiveTab} ariaLabel="Secciones de ventas" />
      </div>
      <div className={styles.content}>
        {renderContent()}
      </div>
    </div>
  );
};

export default Config;
