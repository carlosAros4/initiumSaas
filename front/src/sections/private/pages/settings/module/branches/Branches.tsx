import { useState } from 'react';
import styles from './Branches.module.css';
import { BranchList } from './tabs/BranchList';
import { BranchUsers } from './tabs/BranchUsers';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import PageHeader from '../../../../../transversal/ui/PageHeader/PageHeader';

export interface BranchItem {
  id: number;
  name: string;
  address: string | null;
  phone: string | null;
  active: boolean;
  is_main: boolean;
  userCount: number;
}

export const Branches = () => {
  const [selectedBranch, setSelectedBranch] = useState<BranchItem | null>(null);

  return (
    <div className={styles.container}>
      <PageHeader
        icon={<AccountTreeOutlinedIcon />}
        title="Sucursales"
        subtitle="Crea y edita sucursales, y administra el acceso de usuarios a cada sede."
      />

      {!selectedBranch ? (
        <BranchList onSelectBranch={setSelectedBranch} />
      ) : (
        <BranchUsers branch={selectedBranch} onBack={() => setSelectedBranch(null)} />
      )}
    </div>
  );
};

export default Branches;
