export function ageRatingLabel(age: number): string {
  return age === 0 ? 'ATP' : `+${age}`;
}
