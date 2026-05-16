import { useState, useEffect } from 'react';
import { Tag, Spin, Typography } from 'antd';
import { BulbOutlined } from '@ant-design/icons';
import { getPromptSuggestions, type PromptSuggestionPublic } from '@/api/promptSuggestion';

const { Text } = Typography;

interface PromptSuggestionsProps {
  type: 'image' | 'video';
  onSelect: (prompt: string) => void;
}

function PromptSuggestions({ type, onSelect }: PromptSuggestionsProps) {
  const [suggestions, setSuggestions] = useState<PromptSuggestionPublic[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSuggestions();
  }, [type]);

  const fetchSuggestions = async () => {
    setLoading(true);
    try {
      const data = await getPromptSuggestions(type);
      setSuggestions(data);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <Spin size="small" style={{ marginLeft: 8 }} />;
  }

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <div style={{ marginTop: 6 }}>
      <Text type="secondary" style={{ fontSize: 12, marginRight: 6 }}>
        <BulbOutlined style={{ marginRight: 3 }} />
        推荐提示词:
      </Text>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
        {suggestions.map((item) => (
          <Tag
            key={item.id}
            style={{
              cursor: 'pointer',
              borderRadius: 6,
              margin: 0,
              padding: '2px 8px',
              fontSize: 12,
              background: '#F3F4F6',
              borderColor: '#E5E7EB',
              color: '#374151',
              transition: 'all 0.2s',
            }}
            onClick={() => onSelect(item.prompt)}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#EEF2FF';
              e.currentTarget.style.borderColor = '#4F46E5';
              e.currentTarget.style.color = '#4F46E5';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#F3F4F6';
              e.currentTarget.style.borderColor = '#E5E7EB';
              e.currentTarget.style.color = '#374151';
            }}
          >
            {item.title}
          </Tag>
        ))}
      </div>
    </div>
  );
}

export default PromptSuggestions;
