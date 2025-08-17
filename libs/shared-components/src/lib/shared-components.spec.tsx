import { render } from '@testing-library/react';

import IpwWorkspaceSharedComponents from './shared-components';

describe('IpwWorkspaceSharedComponents', () => {
  it('should render successfully', () => {
    const { baseElement } = render(<IpwWorkspaceSharedComponents />);
    expect(baseElement).toBeTruthy();
  });
});
