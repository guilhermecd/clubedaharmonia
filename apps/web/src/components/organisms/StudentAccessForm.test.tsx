import { ptBR } from '@clube/i18n';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { fakeApi, renderAt } from '../../testing/render';

const student = {
  id: 's1',
  kind: 'student',
  nickname: 'Lia',
  name: null,
  email: null,
  instrument: null,
  noteNaming: 'solfege',
  chordStyle: 'brazilian',
  colorblindMode: false,
  theme: 'auto',
  soundOn: true,
};

async function fill(code: string, nickname: string, pin: string) {
  await userEvent.type(screen.getByLabelText(ptBR.fields.inviteCode), code);
  await userEvent.type(screen.getByLabelText(ptBR.fields.nickname), nickname);
  await userEvent.type(screen.getByLabelText(ptBR.fields.pin), pin);
}

describe('student access', () => {
  it('joins the class and goes to the student home', async () => {
    const fetchMock = fakeApi(201, { accessToken: 'token', user: student });
    const router = renderAt('/student/access');

    await fill('k7mpq3', 'Lia', '0427');
    await userEvent.click(screen.getByRole('button', { name: ptBR.studentAccess.submitJoin }));

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/auth\/students\/join$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ inviteCode: 'K7MPQ3', nickname: 'Lia', pin: '0427' }),
      }),
    );
    await screen.findByText('Oi, Lia!');
    expect(router.state.location.pathname).toBe('/student');
  });

  it('keeps only 4 digits in the PIN', async () => {
    renderAt('/student/access');
    await userEvent.type(screen.getByLabelText(ptBR.fields.pin), '12a345');
    expect(screen.getByLabelText(ptBR.fields.pin)).toHaveValue('1234');
  });

  it('explains a nickname already taken', async () => {
    fakeApi(409, { message: 'nickname already taken in this class' });
    renderAt('/student/access');
    await fill('K7MPQ3', 'Lia', '0427');
    await userEvent.click(screen.getByRole('button', { name: ptBR.studentAccess.submitJoin }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ptBR.errors.nicknameTaken);
  });

  it('on "returning", logs in and explains wrong data or a locked account', async () => {
    const fetchMock = fakeApi(401, { message: 'wrong' });
    renderAt('/student/access');
    await userEvent.click(screen.getByRole('radio', { name: ptBR.studentAccess.returning }));
    await fill('K7MPQ3', 'Lia', '0000');
    await userEvent.click(screen.getByRole('button', { name: ptBR.studentAccess.submitLogin }));
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/auth\/students\/login$/), expect.anything());
    expect(await screen.findByRole('alert')).toHaveTextContent(ptBR.errors.studentCredentials);

    fakeApi(429, { message: 'locked' });
    await userEvent.click(screen.getByRole('button', { name: ptBR.studentAccess.submitLogin }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ptBR.errors.locked);
  });
});
