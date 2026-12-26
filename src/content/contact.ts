/** Longest text accepted in each field, shared by the form, the server and the database. */
export const limits = { name: 80, phone: 24, message: 4000 } as const;
/** The same for questions that become stars at /research */
export const starLimits = { question: 140, name: 30 } as const;
