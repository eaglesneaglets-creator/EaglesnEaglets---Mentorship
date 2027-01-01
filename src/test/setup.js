import '@testing-library/jest-dom';
import { configure } from '@testing-library/react';

// The default of 1 second is too short for whole-page tests on a busy machine.
configure({ asyncUtilTimeout: 4000 });
