class TreeBuilderComponent {
    constructor() {
        this.currentTree = {
            name: 'Árvore Principal',
            nodes: {}
        };
        this.currentEditingNode = null;
        this.init();
    }

    init() {
        this.loadTree();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Tree actions
        document.getElementById('addTreeNode').addEventListener('click', () => {
            this.openNodeModal();
        });

        document.getElementById('importTree').addEventListener('click', () => {
            this.importTree();
        });

        document.getElementById('exportTree').addEventListener('click', () => {
            this.exportTree();
        });

        document.getElementById('clearTree').addEventListener('click', () => {
            this.clearTree();
        });

        // Modal actions
        document.getElementById('saveNode').addEventListener('click', () => {
            this.saveNode();
        });

        document.getElementById('cancelNode').addEventListener('click', () => {
            this.closeNodeModal();
        });

        document.getElementById('addCondition').addEventListener('click', () => {
            this.addCondition();
        });

        // Modal close
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                modal.classList.remove('active');
            });
        });
    }

    async loadTree() {
        try {
            const tree = await apiService.getResponseTree();
            if (tree && Object.keys(tree).length > 0) {
                this.currentTree = tree;
                this.renderTree();
            }
        } catch (error) {
            showToast('Erro ao carregar árvore', 'error');
        }
    }

    renderTree() {
        const treeBuilder = document.getElementById('treeBuilder');
        const treeVisualization = document.getElementById('treeVisualization');
        
        if (!this.currentTree.nodes || Object.keys(this.currentTree.nodes).length === 0) {
            treeBuilder.innerHTML = '<p class="no-tree">Nenhum nó configurado</p>';
            treeVisualization.innerHTML = '<p class="no-tree">Nenhuma árvore configurada</p>';
            return;
        }

        // Render tree builder
        treeBuilder.innerHTML = this.renderTreeNodes();
        
        // Render visualization
        treeVisualization.innerHTML = this.renderTreeVisualization();
        
        // Add event listeners to node actions
        this.setupNodeActions();
    }

    renderTreeNodes() {
        let html = '<div class="tree-nodes">';
        
        Object.entries(this.currentTree.nodes).forEach(([nodeId, node]) => {
            html += `
                <div class="tree-node" data-node-id="${nodeId}">
                    <div class="node-header">
                        <h4>${nodeId}</h4>
                        <div class="node-actions">
                            <button class="btn-icon edit-node" title="Editar">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn-icon delete-node" title="Excluir">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                    <div class="node-content">
                        <p><strong>Mensagem:</strong> ${node.message.substring(0, 100)}${node.message.length > 100 ? '...' : ''}</p>
                        ${node.media ? '<p><strong>Mídia:</strong> Sim</p>' : ''}
                        ${node.conditions ? `<p><strong>Condições:</strong> ${node.conditions.length}</p>` : ''}
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
        return html;
    }

    renderTreeVisualization() {
        let html = '<div class="tree-flow">';
        
        // Start with root node
        if (this.currentTree.nodes.root) {
            html += this.renderNodeFlow('root', this.currentTree.nodes.root, 0);
        }
        
        html += '</div>';
        return html;
    }

    renderNodeFlow(nodeId, node, level) {
        const indent = level * 20;
        let html = `
            <div class="flow-node" style="margin-left: ${indent}px">
                <div class="flow-node-content">
                    <strong>${nodeId}:</strong> ${node.message.substring(0, 50)}...
                </div>
        `;
        
        if (node.conditions) {
            node.conditions.forEach(condition => {
                const nextNode = this.currentTree.nodes[condition.nextNode];
                if (nextNode) {
                    html += `
                        <div class="flow-condition" style="margin-left: ${indent + 20}px">
                            <span class="condition-keywords">${condition.keywords.join(', ')}</span>
                            <i class="fas fa-arrow-right"></i>
                        </div>
                    `;
                    html += this.renderNodeFlow(condition.nextNode, nextNode, level + 1);
                }
            });
        }
        
        html += '</div>';
        return html;
    }

    setupNodeActions() {
        // Edit node
        document.querySelectorAll('.edit-node').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const nodeId = e.target.closest('.tree-node').dataset.nodeId;
                this.editNode(nodeId);
            });
        });

        // Delete node
        document.querySelectorAll('.delete-node').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const nodeId = e.target.closest('.tree-node').dataset.nodeId;
                this.deleteNode(nodeId);
            });
        });
    }

    openNodeModal(nodeId = null) {
        this.currentEditingNode = nodeId;
        const modal = document.getElementById('treeNodeModal');
        
        if (nodeId && this.currentTree.nodes[nodeId]) {
            this.populateNodeModal(this.currentTree.nodes[nodeId], nodeId);
        } else {
            this.clearNodeModal();
        }
        
        modal.classList.add('active');
    }

    populateNodeModal(node, nodeId) {
        document.getElementById('nodeId').value = nodeId;
        document.getElementById('nodeMessage').value = node.message || '';
        document.getElementById('nodeDefaultResponse').value = node.defaultResponse || '';
        
        // Clear and populate conditions
        const conditionsList = document.getElementById('conditionsList');
        conditionsList.innerHTML = '';
        
        if (node.conditions) {
            node.conditions.forEach(condition => {
                this.addConditionToModal(condition);
            });
        }
    }

    clearNodeModal() {
        document.getElementById('nodeId').value = '';
        document.getElementById('nodeMessage').value = '';
        document.getElementById('nodeDefaultResponse').value = '';
        document.getElementById('nodeMedia').value = '';
        document.getElementById('conditionsList').innerHTML = '';
    }

    closeNodeModal() {
        const modal = document.getElementById('treeNodeModal');
        modal.classList.remove('active');
        this.currentEditingNode = null;
    }

    addCondition() {
        this.addConditionToModal();
    }

    addConditionToModal(condition = null) {
        const conditionsList = document.getElementById('conditionsList');
        const conditionId = generateId();
        
        const conditionDiv = document.createElement('div');
        conditionDiv.className = 'condition-item';
        conditionDiv.innerHTML = `
            <div class="condition-header">
                <h5>Condição</h5>
                <button type="button" class="btn-icon remove-condition">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="form-group">
                <label>Palavras-chave (separadas por vírgula)</label>
                <input type="text" class="condition-keywords" value="${condition ? condition.keywords.join(', ') : ''}" placeholder="sim, aceito, ok">
            </div>
            <div class="form-group">
                <label>Próximo nó</label>
                <input type="text" class="condition-next-node" value="${condition ? condition.nextNode : ''}" placeholder="nome_do_proximo_no">
            </div>
            <div class="form-group">
                <label>
                    <input type="checkbox" class="condition-end" ${condition && condition.endConversation ? 'checked' : ''}>
                    Encerrar conversa
                </label>
            </div>
        `;
        
        conditionsList.appendChild(conditionDiv);
        
        // Add remove event
        conditionDiv.querySelector('.remove-condition').addEventListener('click', () => {
            conditionDiv.remove();
        });
    }

    saveNode() {
        const nodeId = document.getElementById('nodeId').value.trim();
        const message = document.getElementById('nodeMessage').value.trim();
        const defaultResponse = document.getElementById('nodeDefaultResponse').value.trim();
        
        if (!nodeId) {
            showToast('ID do nó é obrigatório', 'error');
            return;
        }
        
        if (!message) {
            showToast('Mensagem é obrigatória', 'error');
            return;
        }
        
        // Collect conditions
        const conditions = [];
        document.querySelectorAll('.condition-item').forEach(item => {
            const keywords = item.querySelector('.condition-keywords').value.split(',').map(k => k.trim()).filter(k => k);
            const nextNode = item.querySelector('.condition-next-node').value.trim();
            const endConversation = item.querySelector('.condition-end').checked;
            
            if (keywords.length > 0 && nextNode) {
                conditions.push({
                    keywords,
                    nextNode,
                    endConversation
                });
            }
        });
        
        // Create/update node
        this.currentTree.nodes[nodeId] = {
            message,
            defaultResponse,
            conditions: conditions.length > 0 ? conditions : null,
            media: null // Handle media upload later
        };
        
        this.renderTree();
        this.closeNodeModal();
        showToast('Nó salvo com sucesso!', 'success');
    }

    editNode(nodeId) {
        this.openNodeModal(nodeId);
    }

    deleteNode(nodeId) {
        if (confirm(`Tem certeza que deseja excluir o nó "${nodeId}"?`)) {
            delete this.currentTree.nodes[nodeId];
            this.renderTree();
            showToast('Nó excluído com sucesso!', 'success');
        }
    }

    async exportTree() {
        if (!this.currentTree.nodes || Object.keys(this.currentTree.nodes).length === 0) {
            showToast('Nenhuma árvore para exportar', 'warning');
            return;
        }
        
        const filename = `arvore_resposta_${new Date().toISOString().split('T')[0]}.json`;
        downloadJSON(this.currentTree, filename);
        showToast('Árvore exportada com sucesso!', 'success');
    }

    importTree() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            try {
                const treeData = await readJSONFile(file);
                
                // Validate tree structure
                if (!treeData.nodes || typeof treeData.nodes !== 'object') {
                    throw new Error('Estrutura de árvore inválida');
                }
                
                this.currentTree = treeData;
                this.renderTree();
                showToast('Árvore importada com sucesso!', 'success');
            } catch (error) {
                showToast(`Erro ao importar árvore: ${error.message}`, 'error');
            }
        };
        
        input.click();
    }

    clearTree() {
        if (confirm('Tem certeza que deseja limpar toda a árvore?')) {
            this.currentTree = { name: 'Árvore Principal', nodes: {} };
            this.renderTree();
            showToast('Árvore limpa com sucesso!', 'success');
        }
    }

    async saveTreeToServer() {
        try {
            if (!this.currentTree.nodes || Object.keys(this.currentTree.nodes).length === 0) {
                showToast('Nenhuma árvore para salvar', 'warning');
                return;
            }
            
            await apiService.saveResponseTree(this.currentTree.name, this.currentTree);
            showToast('Árvore salva no servidor!', 'success');
        } catch (error) {
            showToast('Erro ao salvar árvore no servidor', 'error');
        }
    }
}

// Initialize component
const treeBuilderComponent = new TreeBuilderComponent();
