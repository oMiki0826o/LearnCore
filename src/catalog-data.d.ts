import type { Course } from './catalog.js';
import type { Topic } from './curriculum.js';
declare const data: {
  categories: readonly {
    id: string;
    label: string;
    subjects: readonly { id: string; label: string }[];
  }[];
  families: readonly { id: string; label: string }[];
  courses: readonly Course[];
  outlines: Record<string, Topic[]>;
};
export default data;
