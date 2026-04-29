import { KnowledgeItem } from '../../../../types';

export interface KnowledgeTabProps {
    knowledge: KnowledgeItem[];
    onDelete: (id: string) => Promise<void>;
    onRefresh: () => Promise<void>;
    setKnowledge: (knowledge: KnowledgeItem[]) => void;
}

export interface KnowledgeFormState {
    question: string;
    answer: string;
}
