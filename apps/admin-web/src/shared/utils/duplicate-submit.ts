const submittingKeys = new Set<string>();

// Duplicate-submit locks prevent users from creating repeated billing, approval, or auth operations.
export async function preventDuplicateSubmit<T>(key: string, action: () => Promise<T>): Promise<T> {
  if (submittingKeys.has(key)) {
    throw new Error("Duplicate submit blocked");
  }

  submittingKeys.add(key);
  try {
    return await action();
  } finally {
    submittingKeys.delete(key);
  }
}

