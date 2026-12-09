import PropTypes from 'prop-types';
import { alpha, styled } from '@mui/material/styles';
import { SimpleTreeView } from '@mui/x-tree-view/SimpleTreeView';
import { TreeItem } from '@mui/x-tree-view/TreeItem';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { getValue } from '@iiif/helpers';
import { ScrollTo } from './ScrollTo';

const StyledVisibleNode = styled('div')(() => ({}));

/** */
function getStartCanvasId(jsonld) {
  if (jsonld.startCanvas && typeof jsonld.startCanvas === 'string') {
    return jsonld.startCanvas;
  }
  if (jsonld.start) {
    if (jsonld.start.type === 'Canvas' && typeof jsonld.start.id === 'string') {
      return jsonld.start.id;
    }
    if (jsonld.start.type === 'SpecificResource' && typeof jsonld.start.source === 'string') {
      return jsonld.start.source;
    }
  }
  return jsonld.items?.[0]?.id;
}

/** */
function deepFind(treeNode, id) {
  if ((treeNode.data?.id ?? treeNode.id) === id) {
    return treeNode;
  }

  let result = null;

  if (treeNode.items) {
    for (let i = 0; result == null && i < treeNode.items.length; i += 1) {
      result = deepFind(treeNode.items[i], id);
    }
  }

  return result;
}

/** */
const ScrollToForTreeItem = ({ children, itemId, ...props }) => <ScrollTo {...props}>{children}</ScrollTo>;

ScrollToForTreeItem.propTypes = {
  children: PropTypes.node.isRequired,
  itemId: PropTypes.string.isRequired,
};

/** */
const CollapseIcon = (props) => <ExpandMoreIcon {...props} color="action" />;
/** */
const ExpandIcon = (props) => <ChevronRightIcon {...props} color="action" />;
/** */
export function SidebarIndexTableOfContents({
  toggleNode,
  expandNodes,
  setCanvas,
  windowId,
  treeStructure,
  visibleNodeIds,
  expandedNodeIds,
  containerRef,
  nodeIdToScrollTo,
}) {
  /** */
  const handleNodeSelect = (event, itemId) => {
    if (event.key === ' ' || event.key === 'Spacebar') {
      toggleNode(itemId);
    }

    selectTreeItem(itemId);
  };

  /** */
  const handleNodeToggle = (_event, itemIds) => {
    expandNodes(itemIds);
  };

  /** */
  const selectTreeItem = (itemId) => {
    const node = deepFind(treeStructure, itemId);

    // Do not select if there are no canvases listed or it has children
    if (!node?.items || node.items.length === 0) {
      return;
    }
    const target = getStartCanvasId(node);
    const [canvasId, fragment = ''] = target.split('#');
    const timeMatch = fragment.match(/(?:^|&)t=([\d.]+)/);
    const startTime = timeMatch ? parseFloat(timeMatch[1]) : undefined;
    setCanvas(windowId, canvasId, null, { startTime });
  };

  if (!treeStructure) {
    return null;
  }

  /** */
  const renderTree = (node) =>
    node?.type === 'Range' && (
      <ScrollToForTreeItem
        containerRef={containerRef}
        key={node.id}
        itemId={node.id}
        offsetTop={96}
        scrollTo={nodeIdToScrollTo === node.id}
      >
        <TreeItem
          itemId={node.id}
          label={
            <StyledVisibleNode
              sx={(theme) => ({
                backgroundColor:
                  visibleNodeIds.indexOf(node.id) !== -1 &&
                  alpha(theme.palette.highlights?.primary || theme.palette.action.selected, 0.35),
                display: visibleNodeIds.indexOf(node.id) !== -1 && 'inline',
              })}
            >
              {getValue(node.label)}
            </StyledVisibleNode>
          }
        >
          {node.items && node.items.length > 0 ? node.items.map(renderTree) : null}
        </TreeItem>
      </ScrollToForTreeItem>
    );

  return (
    <SimpleTreeView
      sx={{ flexGrow: 1 }}
      slots={{
        collapseIcon: CollapseIcon,
        endIcon: null,
        expandIcon: ExpandIcon,
      }}
      onSelectedItemsChange={handleNodeSelect}
      onExpandedItemsChange={handleNodeToggle}
      expandedItems={expandedNodeIds}
    >
      {Array.isArray(treeStructure.items) && treeStructure.items.length > 0 ? (
        treeStructure.items.map((n) => renderTree(n))
      ) : (
        <p>No items found</p>
      )}
    </SimpleTreeView>
  );
}

SidebarIndexTableOfContents.propTypes = {
  containerRef: PropTypes.oneOfType([PropTypes.func, PropTypes.shape({ current: PropTypes.instanceOf(Element) })]).isRequired,
  expandedNodeIds: PropTypes.arrayOf(PropTypes.string).isRequired,
  expandNodes: PropTypes.func.isRequired,
  nodeIdToScrollTo: PropTypes.string.isRequired,
  setCanvas: PropTypes.func.isRequired,
  toggleNode: PropTypes.func.isRequired,
  treeStructure: PropTypes.shape({
    id: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    items: PropTypes.arrayOf(
      PropTypes.shape({
        id: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        items: PropTypes.array,
      }),
    ),
  }).isRequired,
  visibleNodeIds: PropTypes.arrayOf(PropTypes.string).isRequired,
  windowId: PropTypes.string.isRequired,
};
