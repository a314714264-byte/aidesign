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
      <Text style={{ fontSize: 12, marginRight: 6, color: '#86868B', fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif" }}>
        <BulbOutlined style={{ marginRight: 3, color: '#007AFF' }} />
        推荐提示词:
      </Text>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
        {suggestions.map((item) => (
          <Tag
            key={item.id}
            style={{
              cursor: 'pointer',
              borderRadius: 20,
              margin: 0,
              padding: '2px 12px',
              fontSize: 12,
              background: 'rgba(0, 122, 255, 0.06)',
              borderColor: 'rgba(0, 122, 255, 0.15)',
              color: '#1D1D1F',
              transition: 'all 0.2s ease',
              lineHeight: '22px',
              fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Noto Sans SC', sans-serif",
            }}
            onClick={() => onSelect(item.prompt)}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#007AFF';
              e.currentTarget.style.borderColor = '#007AFF';
              e.currentTarget.style.color = '#fff';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(0, 122, 255, 0.06)';
              e.currentTarget.style.borderColor = 'rgba(0, 122, 255, 0.15)';
              e.currentTarget.style.color = '#1D1D1F';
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
