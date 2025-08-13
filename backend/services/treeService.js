const ResponseTree = require('../models/ResponseTree');
const logger = require('../utils/logger');

class TreeService {
  async getActiveTree() {
    try {
      const tree = await ResponseTree.findOne({
        where: { is_active: true }
      });
      return tree ? tree.tree_data : null;
    } catch (error) {
      logger.error('Erro ao buscar árvore ativa:', error);
      return null;
    }
  }

  async saveTree(name, treeData) {
    try {
      // Desativar árvore atual
      await ResponseTree.update(
        { is_active: false },
        { where: { is_active: true } }
      );

      // Criar nova árvore
      const tree = await ResponseTree.create({
        name,
        tree_data: treeData,
        is_active: true
      });

      return tree;
    } catch (error) {
      logger.error('Erro ao salvar árvore:', error);
      throw error;
    }
  }

  async processResponse(conversation, userMessage) {
    try {
      const tree = await this.getActiveTree();
      if (!tree) return null;

      const currentNodeId = conversation.current_node || 'root';
      const currentNode = tree.nodes[currentNodeId];
      
      if (!currentNode) return null;

      // Verificar condições
      for (const condition of currentNode.conditions || []) {
        if (this.matchCondition(userMessage, condition.keywords)) {
          const nextNode = tree.nodes[condition.nextNode];
          
          return {
            message: nextNode ? nextNode.message : 'Obrigado pelo contato!',
            media: nextNode ? nextNode.media : null,
            nextNode: condition.nextNode,
            endConversation: condition.endConversation || false
          };
        }
      }

      // Resposta padrão se não encontrar condição
      return {
        message: currentNode.defaultResponse || 'Não entendi sua resposta. Tente novamente.',
        nextNode: currentNodeId,
        endConversation: false
      };

    } catch (error) {
      logger.error('Erro ao processar resposta da árvore:', error);
      return null;
    }
  }

  matchCondition(userMessage, keywords) {
    const message = userMessage.toLowerCase();
    return keywords.some(keyword => 
      message.includes(keyword.toLowerCase())
    );
  }

  validateTreeStructure(treeData) {
    try {
      if (!treeData.nodes || typeof treeData.nodes !== 'object') {
        return { valid: false, error: 'Estrutura de nós inválida' };
      }

      if (!treeData.nodes.root) {
        return { valid: false, error: 'Nó raiz não encontrado' };
      }

      // Validar cada nó
      for (const [nodeId, node] of Object.entries(treeData.nodes)) {
        if (!node.message) {
          return { valid: false, error: `Mensagem não definida para o nó ${nodeId}` };
        }

        if (node.conditions) {
          for (const condition of node.conditions) {
            if (!condition.keywords || !Array.isArray(condition.keywords)) {
              return { valid: false, error: `Palavras-chave inválidas no nó ${nodeId}` };
            }
            if (!condition.nextNode || !treeData.nodes[condition.nextNode]) {
              return { valid: false, error: `Nó de destino inválido no nó ${nodeId}` };
            }
          }
        }
      }

      return { valid: true };
    } catch (error) {
      return { valid: false, error: error.message };
    }
  }
}

module.exports = new TreeService();
