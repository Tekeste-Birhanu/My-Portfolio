import type { ProjectFormValues } from "../../lib/project-admin.ts";
export const technologyIdToken = (id: string) => `technology:${id}`;
export const newTechnologyToken = (name: string) => `new:${name}`;

export function projectState(
  values: ProjectFormValues,
  technologyIds: string[],
  newTechnologyNames: string[],
  technologyOrder: string[],
) {
  return JSON.stringify([
    values,
    technologyIds,
    newTechnologyNames,
    technologyOrder,
  ]);
}

export function removeTechnologyFromProjectState(
  state: string,
  technologyId: string,
) {
  try {
    const parsed: unknown = JSON.parse(state);
    if (!Array.isArray(parsed) || parsed.length !== 4) return state;
    const [values, rawTechnologyIds, rawNewTechnologyNames, rawTechnologyOrder] =
      parsed;
    if (
      typeof values !== "object" ||
      values === null ||
      !Array.isArray(rawTechnologyIds) ||
      !rawTechnologyIds.every((id): id is string => typeof id === "string") ||
      !Array.isArray(rawNewTechnologyNames) ||
      !rawNewTechnologyNames.every((name): name is string => typeof name === "string") ||
      !Array.isArray(rawTechnologyOrder) ||
      !rawTechnologyOrder.every((token): token is string => typeof token === "string")
    ) {
      return state;
    }
    return projectState(
      values as ProjectFormValues,
      rawTechnologyIds.filter((id) => id !== technologyId),
      rawNewTechnologyNames,
      rawTechnologyOrder.filter(
        (token) => token !== technologyIdToken(technologyId),
      ),
    );
  } catch {
    return state;
  }
}
