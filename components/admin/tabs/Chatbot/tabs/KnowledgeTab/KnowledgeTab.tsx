import React, { useEffect, useState } from 'react';
import { useToast } from '../../../../../../hooks/useToast';
import { useKnowledge } from './hooks/useKnowledge';
import { useSuperAdminAuth } from '../../../../../../contexts/SuperAdminContext';
import { QAForm } from './components/QAForm';
import { FileUploader } from './components/FileUploader';
import { TextImporter } from './components/TextImporter';
import { UrlImporter } from './components/UrlImporter';
import { KnowledgeTable } from './components/KnowledgeTable';
import { KnowledgeItem, QAFormState } from './types';

type AddMethod = 'qa' | 'file' | 'text' | 'url';

export const KnowledgeTab: React.FC = () => {
  const toast = useToast();
  const { requireSuperAdmin } = useSuperAdminAuth();
  const {
    items, loading,
    fetchItems, createItem, updateItem, deleteItem,
    toggleActive, uploadFile, importFromText, importFromUrl, deleteInactive,
  } = useKnowledge();

  const [editingItem, setEditingItem] = useState<KnowledgeItem | null>(null);
  const [addMethod, setAddMethod] = useState<AddMethod>('qa');

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const handleQASave = async (data: QAFormState) => {
    try {
      if (editingItem) {
        await updateItem(editingItem.id, data);
        setEditingItem(null);
        toast.success('Item updated');
      } else {
        await createItem(data);
        toast.success('Item saved');
      }
    } catch (e: any) { toast.error(e.message ?? 'Failed to save'); }
  };

  const handleEdit = (item: KnowledgeItem) => {
    setEditingItem(item);
    setAddMethod('qa');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: number) => {
    try { await deleteItem(id); toast.success('Item deleted'); }
    catch (e: any) { toast.error(e.message ?? 'Failed to delete'); }
  };

  const handleToggle = async (id: number) => {
    try { await toggleActive(id); }
    catch (e: any) { toast.error(e.message ?? 'Failed to toggle'); }
  };

  const handleDeleteInactive = async () => {
    try { await deleteInactive(); toast.success('Inactive items deleted'); }
    catch (e: any) { toast.error(e.message ?? 'Failed to delete inactive'); }
  };

  const handleUpload = async (file: File) => {
    try { return await uploadFile(file); }
    catch (e: any) { toast.error(e.message ?? 'Upload failed'); throw e; }
  };

  const handleTextImport = async (data: { title: string; content: string; category: string }) => {
    try { await importFromText(data); toast.success('Text saved to knowledge base'); }
    catch (e: any) { toast.error(e.message ?? 'Failed to import'); }
  };

  const handleUrlImport = async (data: { url: string; category: string }) => {
    try { return await importFromUrl(data); }
    catch (e: any) { toast.error(e.message ?? 'Failed to import URL'); throw e; }
  };

  const METHODS: { id: AddMethod; label: string }[] = [
    { id: 'qa',    label: 'Q&A Pair' },
    { id: 'file',  label: 'Upload File' },
    { id: 'text',  label: 'Paste Text' },
    { id: 'url',   label: 'Crawl URL' },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="bg-gray-50/80 px-4 py-2 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-xs font-bold text-gray-500 uppercase">
            {editingItem ? 'Edit Knowledge' : 'Add Knowledge'}
          </h3>
          {!editingItem && (
            <div className="flex gap-1 bg-gray-200/50 p-0.5 rounded-lg">
              {METHODS.map(m => (
                <button
                  key={m.id}
                  onClick={() => setAddMethod(m.id)}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all ${
                    addMethod === m.id ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}
        </div>
        
        <div className="p-3">
          {addMethod === 'qa' && (
            <QAForm
              editing={editingItem}
              onSave={data => requireSuperAdmin(() => handleQASave(data))}
              onCancel={editingItem ? () => { setEditingItem(null); setAddMethod('qa'); } : undefined}
            />
          )}
          {addMethod === 'file' && !editingItem && <FileUploader onUpload={handleUpload} />}
          {addMethod === 'text' && !editingItem && <TextImporter onSave={data => requireSuperAdmin(() => handleTextImport(data))} />}
          {addMethod === 'url'  && !editingItem && <UrlImporter onImport={handleUrlImport} />}
        </div>
      </div>

      <KnowledgeTable
        items={items}
        loading={loading}
        onEdit={handleEdit}
        onDelete={id => requireSuperAdmin(() => handleDelete(id))}
        onToggle={handleToggle}
        onDeleteInactive={() => requireSuperAdmin(handleDeleteInactive)}
      />
    </div>
  );
};
