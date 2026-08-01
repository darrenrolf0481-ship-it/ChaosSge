import React, { useState } from 'react';
import { ChevronDown, FolderOpen, Folder, FileCode, Edit2, Check, GitBranch } from 'lucide-react';

export const FileTree = ({ 
  parentId, 
  level = 0, 
  fileTree, 
  gitRepo, 
  renamingId, 
  activeFileId, 
  newName,
  setNewName,
  setRenamingId,
  toggleFolder,
  handleFileSwitch,
  setContextMenu,
  moveItem,
  handleConfirmRename,
  isSearching
}: any) => {
  const items = fileTree.get(parentId) || [];
  const [touchStartId, setTouchStartId] = useState<string | null>(null);
  const [touchStartX, setTouchStartX] = useState<number>(0);
  
  const handleTouchStart = (e: React.TouchEvent, id: string) => {
    setTouchStartId(id);
    setTouchStartX(e.touches[0].clientX);
  };
  
  const handleTouchMove = (e: React.TouchEvent, item: any, isExpanded: boolean) => {
    if (touchStartId !== item.id) return;
    const currentX = e.touches[0].clientX;
    const diff = currentX - touchStartX;
    
    // Swipe right to open folder
    if (diff > 50 && item.type === 'folder' && !isExpanded) {
      toggleFolder(item.id);
      setTouchStartId(null);
    }
    // Swipe left to close folder
    else if (diff < -50 && item.type === 'folder' && isExpanded) {
      toggleFolder(item.id);
      setTouchStartId(null);
    }
  };
  
  const handleTouchEnd = () => {
    setTouchStartId(null);
  };
  
  return (
    <>
      {items.map((item: any) => {
        const isModified = gitRepo?.modified?.includes(item.id) || false;
        const isStaged = gitRepo?.staged?.includes(item.id) || false;
        const isRenaming = renamingId === item.id;
        const isExpanded = item.isOpen || isSearching;

        return (
          <div key={item.id} className="flex flex-col">
            <div 
              draggable={true}
              onDragStart={(e) => { e.dataTransfer.setData('text/plain', item.id); }}
              onDragOver={(e) => { if (item.type === 'folder') e.preventDefault(); }}
              onDrop={(e) => { if (item.type === 'folder') { e.preventDefault(); const draggedId = e.dataTransfer.getData('text/plain'); moveItem(draggedId, item.id); } }}
              onTouchStart={(e) => handleTouchStart(e, item.id)}
              onTouchMove={(e) => handleTouchMove(e, item, isExpanded)}
              onTouchEnd={handleTouchEnd}
              className={`group flex items-center gap-3 px-3 py-2 rounded-none text-[11px] font-mono uppercase tracking-wider transition-all duration-150 cursor-pointer ${
                activeFileId === item.id 
                  ? 'bg-red-600 text-white border border-red-500 font-bold' 
                  : item.type === 'folder' 
                    ? (isExpanded ? 'bg-[#1A1A1A] text-white border border-[#333]' : 'hover:bg-[#151515] text-[#999999] hover:text-white border border-transparent')
                    : `hover:bg-[#151515] text-[#888888] hover:text-[#EDEDED] border border-transparent ${isModified ? 'border-l-2 border-l-orange-500' : isStaged ? 'border-l-2 border-l-green-500' : ''}`
              }`}
              style={{ paddingLeft: `${level * 12 + 12}px` }}
              onClick={() => item.type === 'folder' ? toggleFolder(item.id) : handleFileSwitch(item.id)}
              onContextMenu={(e) => {
                e.preventDefault();
                setContextMenu({ x: e.clientX, y: e.clientY, itemId: item.id });
              }}
            >
              {item.type === 'folder' ? (
                <div className="flex items-center gap-1.5">
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform shrink-0 ${isExpanded ? '' : '-rotate-90'}`} />
                  {isExpanded ? <FolderOpen className="w-3.5 h-3.5 shrink-0" /> : <Folder className="w-3.5 h-3.5 shrink-0" />}
                </div>
              ) : (
                <FileCode className={`w-3.5 h-3.5 shrink-0 ${isModified ? 'text-orange-500' : isStaged ? 'text-green-500' : ''}`} />
              )}
              
              {isRenaming ? (
                <input
                  autoFocus
                  className="flex-1 bg-red-950/40 border border-red-500/50 rounded px-2 py-0.5 text-white outline-none font-mono text-[10px]"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConfirmRename();
                    if (e.key === 'Escape') { setRenamingId(null); setNewName(''); }
                  }}
                  onBlur={handleConfirmRename}
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span className={`flex-1 truncate flex items-center gap-2`}>
                  {item.name}
                  {isModified && <Edit2 className="w-3 h-3 text-orange-500 shrink-0" />}
                  {isStaged && <Check className="w-3 h-3 text-green-500 shrink-0" />}
                  {!isModified && !isStaged && item.type === 'file' && <GitBranch className="w-3 h-3 text-gray-700 shrink-0" />}
                </span>
              )}
            </div>
            {item.type === 'folder' && isExpanded && (
              <FileTree 
                parentId={item.id} 
                level={level + 1} 
                fileTree={fileTree} 
                gitRepo={gitRepo} 
                renamingId={renamingId} 
                activeFileId={activeFileId} 
                newName={newName}
                setNewName={setNewName}
                setRenamingId={setRenamingId}
                toggleFolder={toggleFolder}
                handleFileSwitch={handleFileSwitch}
                setContextMenu={setContextMenu}
                moveItem={moveItem}
                handleConfirmRename={handleConfirmRename}
                isSearching={isSearching}
              />
            )}
          </div>
        );
      })}
    </>
  );
};
