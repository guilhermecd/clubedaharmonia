import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FormField } from './FormField';

describe('FormField', () => {
  it('links the label and the hint to the input', () => {
    render(<FormField label="Apelido" hint="Como o professor vê você" />);
    const input = screen.getByLabelText('Apelido');
    expect(input).toHaveAccessibleDescription('Como o professor vê você');
  });
});
