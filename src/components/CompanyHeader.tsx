import React from 'react';
import PrintHeader from './PrintHeader';

const CompanyHeader = React.memo(() => {
  return (
    <>
      <PrintHeader />
    </>
  );
});

CompanyHeader.displayName = 'CompanyHeader';

export default CompanyHeader;
