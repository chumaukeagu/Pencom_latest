import { useState } from 'react';
import { Globe, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useI18n, LANGUAGES } from '@/lib/i18n';

interface LanguageSelectorProps {
  variant?: 'default' | 'sidebar' | 'compact';
}

export default function LanguageSelector({ variant = 'default' }: LanguageSelectorProps) {
  const { language, country, setLanguage, setCountry, getLanguageConfig, getCountryConfig, t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);

  const currentLanguage = getLanguageConfig();
  const currentCountry = getCountryConfig();

  const handleLanguageChange = (newLanguage: string) => {
    setLanguage(newLanguage);
    setIsOpen(false);
  };

  const handleCountryChange = (newCountry: string) => {
    setCountry(newCountry);
    setIsOpen(false);
  };

  // Sidebar variant - simplified display
  if (variant === 'sidebar') {
    return (
      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger asChild>
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full justify-start text-white/80 hover:text-white hover:bg-white/10"
          >
            <Globe className="h-4 w-4 mr-2" />
            <span className="text-sm">
              {currentCountry?.flag} {currentLanguage?.name}
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuLabel>Choose Language & Region</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {LANGUAGES.map((lang) => (
            <div key={lang.code}>
              <DropdownMenuItem 
                onClick={() => handleLanguageChange(lang.code)}
                className="flex items-center justify-between"
              >
                <div className="flex items-center">
                  <span className="mr-2">{lang.flag}</span>
                  <span>{lang.name}</span>
                </div>
                {language === lang.code && <Check className="h-4 w-4" />}
              </DropdownMenuItem>
              {language === lang.code && lang.countries.length > 1 && (
                <div className="ml-6 border-l-2 border-gray-200">
                  {lang.countries.map((countryOption) => (
                    <DropdownMenuItem
                      key={countryOption.code}
                      onClick={() => handleCountryChange(countryOption.code)}
                      className="flex items-center justify-between text-sm pl-4"
                    >
                      <div className="flex items-center">
                        <span className="mr-2">{countryOption.flag}</span>
                        <span>{countryOption.name}</span>
                      </div>
                      {country === countryOption.code && <Check className="h-3 w-3" />}
                    </DropdownMenuItem>
                  ))}
                </div>
              )}
            </div>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  // Compact variant - just the flag
  if (variant === 'compact') {
    return (
      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
            <span className="text-lg">{currentCountry?.flag || '🌐'}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel>Language & Region</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {LANGUAGES.map((lang) => (
            <div key={lang.code}>
              <DropdownMenuItem 
                onClick={() => handleLanguageChange(lang.code)}
                className="flex items-center justify-between"
              >
                <div className="flex items-center">
                  <span className="mr-2">{lang.flag}</span>
                  <span>{lang.name}</span>
                </div>
                {language === lang.code && <Check className="h-4 w-4" />}
              </DropdownMenuItem>
              {language === lang.code && lang.countries.length > 1 && (
                <div className="ml-6 border-l-2 border-gray-200">
                  {lang.countries.map((countryOption) => (
                    <DropdownMenuItem
                      key={countryOption.code}
                      onClick={() => handleCountryChange(countryOption.code)}
                      className="flex items-center justify-between text-sm pl-4"
                    >
                      <div className="flex items-center">
                        <span className="mr-2">{countryOption.flag}</span>
                        <span>{countryOption.name}</span>
                      </div>
                      {country === countryOption.code && <Check className="h-3 w-3" />}
                    </DropdownMenuItem>
                  ))}
                </div>
              )}
            </div>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  // Default variant - full display
  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="flex items-center space-x-2">
          <Globe className="h-4 w-4" />
          <span className="hidden sm:inline">
            {currentCountry?.flag} {currentLanguage?.name}
          </span>
          <span className="sm:hidden">
            {currentCountry?.flag}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="text-center">
          Choose Your Language & Region
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        {LANGUAGES.map((lang) => (
          <div key={lang.code}>
            <DropdownMenuItem 
              onClick={() => handleLanguageChange(lang.code)}
              className="flex items-center justify-between font-medium"
            >
              <div className="flex items-center">
                <span className="mr-3 text-lg">{lang.flag}</span>
                <span>{lang.name}</span>
              </div>
              {language === lang.code && <Check className="h-4 w-4 text-blue-600" />}
            </DropdownMenuItem>
            
            {/* Show country options for selected language */}
            {language === lang.code && lang.countries.length > 1 && (
              <div className="ml-8 border-l-2 border-gray-100 pl-2 my-1">
                {lang.countries.map((countryOption) => (
                  <DropdownMenuItem
                    key={countryOption.code}
                    onClick={() => handleCountryChange(countryOption.code)}
                    className="flex items-center justify-between text-sm py-1"
                  >
                    <div className="flex items-center">
                      <span className="mr-2">{countryOption.flag}</span>
                      <span className="text-gray-600">{countryOption.name}</span>
                    </div>
                    {country === countryOption.code && (
                      <Check className="h-3 w-3 text-blue-600" />
                    )}
                  </DropdownMenuItem>
                ))}
              </div>
            )}
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}